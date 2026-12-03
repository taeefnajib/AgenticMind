# Reliability: state, checkpoints and recovery

This page explains what happens to a run's state while it executes, and what AgenticMind guarantees when a
process crashes, restarts or waits for a person. It summarises [ADR-0013](../adr/0013-checkpoints-approval-resume.md)
(checkpoints, approval, resume) and [ADR-0039](../adr/0039-durable-execution.md) (job queue, leases, recovery).
Execution semantics are in [runtime.md](runtime.md).

## In short

| Concern | Guarantee |
|---|---|
| Graph edits during a run | None affect it: a run executes an immutable snapshot of the IR revision it started from. |
| Unit of recovery | A finished node. Finished nodes are restored from checkpoints, never re-run. |
| Worker or server crash | Another worker reclaims the run after its lease expires (30 s by default) and continues it. |
| Graceful shutdown | Running jobs are handed back to the queue, not failed. |
| Side effects | A non-idempotent node that was in flight is never repeated automatically; the run waits for a manual, forced resume. |
| Waiting for a person | A durable `waiting` state: no thread, task or connection is held, and it survives restarts. |
| Runaway recovery | At most 3 recovery attempts per run, then `RUN_RECOVERY_LIMIT`. |
| Secrets | Never stored in checkpoints; resolved again from the environment on resume. |

## State model

### The graph is versioned and immutable per run
Every saved change to a project creates a new, append-only revision of the canonical IR. Starting a run stores a
copy of that revision's document with the run (`ir_snapshot`). The execution plan is compiled from the snapshot,
and again from the same snapshot on every resume, so editing or reverting the graph never changes a run in flight.

### Run state lives in four records
| Record | What it holds |
|---|---|
| Run | Status (`queued`, `running`, `waiting`, `succeeded`, `failed`, `cancelled`), IR snapshot, inputs, run targets, outputs, error. |
| Trace events | An append-only, gap-free sequence (`seq` 1..n) of everything that happened: `node_started`, `node_succeeded`, model and tool calls, etc. |
| Checkpoints | One per finished top-level node (below). |
| Job | The run's place in the queue: kind (`start` / `resume`), owner, lease expiry, attempts, cancel flag. |

These live in the API database: SQLite by default, PostgreSQL for several processes.

### Node state transitions
```
pending ──▶ running ──▶ succeeded
                   ├──▶ failed      (after retries; fails the run, fail-fast)
                   ├──▶ waiting     (a can_suspend node asked a person)
                   └──▶ cancelled
pending ──▶ skipped                 (branch not activated, or all producers of a required input skipped)
```

### Checkpoints
After every top-level node finishes (succeeded or skipped), the engine emits a checkpoint with the node's exact
outputs, the branches it activated and the run outputs so far. The API upserts it into `run_checkpoints`.

A checkpoint is marked **non-restorable** when a value is not JSON-serialisable or contains a resolved secret
value. Such a node simply runs again on resume. Secret values are never written to a checkpoint.

## Recovery

### Durable jobs and leases
Each run is a job in a database queue. A worker claims it with one conditional `UPDATE`, which is atomic on both
SQLite and PostgreSQL, so two workers never hold the same run. While it runs, the worker renews the lease every
`lease_seconds / 3` (about every 10 s).

Workers run embedded in the API process by default, or as separate `agenticmind-worker` processes sharing a
PostgreSQL database and data directory.

### When a process dies
1. The dead worker stops renewing its lease.
2. Once the lease expires, any worker can claim the job. The claim counts as a recovery (`attempts > 1`).
3. The worker rebuilds the run from its restorable checkpoints: finished nodes are restored with their outputs
   and branches, and event numbering continues from the last stored `seq`.
4. Nodes without a restorable checkpoint run again.

This was verified by killing a real worker process mid-run: a second worker reclaimed the run, the checkpointed
node had started once, and the in-flight node twice.

### Side effects are not repeated silently
Nodes declare `ExecutionPolicy(idempotent=...)` in their manifest. Before continuing an interrupted run, the API
looks for **non-idempotent nodes that started but did not finish** (from the trace events and checkpoints).

If it finds any, the run is not continued automatically. It fails with `RUN_INTERRUPTED`, and a person resumes it
with `force=true` once they have checked the side effect (for example, whether the email was already sent).

Built-in nodes marked non-idempotent include Agent, MCP Call, Tool Router, Code, Save Conversation Turn and the
Auto Ontology query node.

### Graceful shutdown
On shutdown, a worker stops claiming new jobs, gives running runs a grace period, then releases their jobs back to
the queue. The run stays `running`, and another worker (or the restarted server) continues it straight away.

### Limits
Recovery is capped by `AGENTICMIND_MAX_RUN_ATTEMPTS` (default 3). After that the run fails with
`RUN_RECOVERY_LIMIT`, so a node that crashes its worker every time cannot loop forever.

## Waiting for people (human in the loop)
A node declaring `can_suspend` (such as Human Approval) raises `SuspendNode` with a request and a JSON Schema for
the response.

1. The node becomes `waiting`. Independent branches finish, then the run ends as `waiting`. Nothing is left
   running.
2. The request appears in the Approvals inbox (`run_waits`).
3. `POST /api/runs/{id}/resume` validates the response against the schema, claims the run atomically
   (`waiting → running`, so a double submit gets 409) and re-queues it.
4. The run continues from its checkpoints, and the node receives the response as `ctx.resume_value`.

A waiting run can also be cancelled. Suspending inside a loop body is rejected (`SUSPEND_IN_LOOP`).

## Failures inside a run
These protect a run before recovery is needed:
- **Retries:** only errors marked retryable (`TransientNodeError`), up to the node's `max_attempts`, with
  exponential backoff. Timeouts are retried only for idempotent nodes.
- **Timeouts:** per node, from the manifest, overridable in the IR (`execution.timeout_seconds`).
- **Fail-fast:** the first node failure after retries cancels in-flight nodes and fails the run.
- **Model calls:** streamed model calls are retried on transient errors before any text arrives
  ([ADR-0041](../adr/0041-faster-agent-runs.md)).
- **Tools:** a tool that fails permanently is marked unavailable for the rest of the agent run, so agents do not
  retry it in a loop (ADR-0041).

## Cancellation
A queued run is cancelled at once. A running run is cancelled cooperatively: the cancel flag reaches the worker
that owns it on its next heartbeat, even in another process.

## Limitations
- **Recovery granularity is a whole node.** A long node interrupted half-way runs again from its start, or, if it
  is non-idempotent, waits for a forced resume.
- **Agent loops are one node.** An Agent's internal model and tool steps are not checkpointed one by one, so
  an interrupted Agent needs a forced resume, which runs it again from the start.
- **Loop iterations** are not checkpointed individually.
- **No approval inside an agent loop:** an agent cannot pause for approval before an individual tool call yet.
- **No approval expiry or reminders.**
- **No priority queues or per-project concurrency limits.**
- **Several processes need a shared database and data directory:** PostgreSQL, or one SQLite file on a single host.

## Settings
| Variable | Default | Effect |
|---|---|---|
| `AGENTICMIND_DATABASE_URL` | `sqlite:///./.agenticmind/agenticmind.db` | Where runs, events, checkpoints and jobs are stored |
| `AGENTICMIND_LEASE_SECONDS` | `30` | How long a dead worker's run stays claimed before recovery |
| `AGENTICMIND_MAX_RUN_ATTEMPTS` | `3` | Recovery attempts per run |
| `AGENTICMIND_MAX_CONCURRENCY` | `8` | Runs per worker |
| `AGENTICMIND_EMBEDDED_WORKER` | `1` | Run a worker inside the API process; set `0` when using separate workers |

To scale out: `docker compose --profile postgres --profile workers up --scale worker=3`.
