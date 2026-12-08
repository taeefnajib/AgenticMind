# I Kept Rewriting the Same AI Agent, So I Built a Platform to Stop

*How I built AgenticMind, an open-source platform to build, evaluate and ship AI agents visually*

![AgenticMind: Wingman builds a workflow from a description, then it answers in Chat](../assets/demo.gif)

---

## The problem

Every AI agent I built started the same way. A fresh folder, a `requirements.txt`, and the same handful of
libraries: an LLM client, a vector database, a web framework. Then the same code, again: a retry loop around
the model call, a document loader, a chunker, an embedding step, a retrieval function, a prompt template, a tool
calling loop, and a FastAPI app to expose it all.

None of that code was the interesting part. The interesting part was the *shape* of the agent: which model, which
tools, what it retrieves, how it reasons, what it refuses to do. But the shape was buried under hundreds of lines
of plumbing, and every project had its own slightly different copy.

Frameworks help with part of this. LangChain, LangGraph and others are good at orchestration: wiring model calls
and tools together. But building the agent is only the first step of shipping one. Once it works on my machine, I
still need answers to harder questions:

- **Is it any good?** How accurate is it on fifty real questions, not the three I tried by hand?
- **Did my change make it better or worse?** Which answers changed, and did it get slower or more expensive?
- **What did it actually do?** Which tool did it call, with what arguments, and why did it take 40 seconds?
- **How do I version it, share it and roll it back?**
- **How do I run it in production**, behind an API, on a schedule, or inside another assistant?

Every project answered those questions with more custom code, or not at all.

![Frameworks cover building and running; a product needs the whole lifecycle](images/lifecycle.png)

## The solution

I wanted the tool I kept wishing for: something like n8n, but built for AI agents, covering the whole lifecycle
rather than only orchestration.

**AgenticMind** is that tool. You drag nodes onto a canvas, connect their typed ports and press Run. The same graph
can then be evaluated against a dataset, versioned on GitHub, exposed as a REST API or an MCP tool, exported as a
standalone FastAPI app, or deployed with Docker, Kubernetes or Cloud Run.

A few principles shaped it from day one:

1. **The graph is the source of truth, not the UI.** Every project is stored as a canonical, versioned
   intermediate representation (IR). The canvas is one way to edit it; an assistant, the API and a CLI are others.
2. **Own the runtime.** AgenticMind executes graphs with its own engine instead of wrapping a framework. That is
   what makes traces, checkpoints, evaluation and export first-class rather than bolted on.
3. **Typed everything.** Ports have types, so connecting a document list to a number input fails while you edit,
   not at 2 a.m. in production.
4. **Honest about deployment.** Not every graph can run everywhere. Each deployment target is checked for what it
   can actually run before anything is deployed.
5. **Yours.** It is MIT-licensed and runs on your own machine. Sign-in is off by default, and API keys are stored
   as references, never inside projects, traces or exported code.

Here is what that looks like in practice. This agent answers questions about an employee handbook. It searched the
handbook, then used a calculator, and each tool call is listed under the answer:

![An agent in Chat, with its tool calls listed under the answer](../assets/chat.jpg)

## The architecture

AgenticMind is a monorepo with a strict dependency direction. The core packages know nothing about web frameworks,
databases or model SDKs; everything specific plugs in from the outside.

![AgenticMind architecture](images/architecture.png)

From the bottom up:

- **IR (`packages/ir`).** The canonical graph schema, written as Pydantic models and published as JSON Schema. It
  separates *data edges* (values flowing between ports) from *control edges* (which branch runs). Schemas are
  versioned, and older projects are migrated forward automatically. Serialisation is deterministic, which keeps
  diffs on GitHub readable.
- **Node SDK (`packages/node-sdk`).** The contract every node implements: typed input and output ports, a manifest
  (version, permissions, timeout, retry policy, idempotency), a JSON Schema for its settings and an async handler.
  Nodes never touch the UI.
- **Node registry (`packages/node-registry`).** Discovers node packages through Python entry points, tracks versions
  and trust levels. Third-party nodes run in isolated worker processes with the permissions they declare.
- **Runtime (`packages/runtime`).** A validation pipeline (schema, types, cycles, secrets, permissions), a compiler
  that turns a graph into an execution plan, and an engine that schedules nodes, enforces timeouts and retries, and
  emits trace events.
- **Node packages (`nodes/*`).** About 80 built-in nodes in five packages: core, data, RAG, agents and semantic
  (databases and ontologies).
- **Adapters.** Model providers and vector stores sit behind small interfaces, so a node asks for "a chat model" or
  "a vector store" and does not care which one.
- **API (`apps/api`).** A FastAPI control plane for projects, revisions, runs, evaluation, deployment, triggers,
  GitHub and the MCP server.
- **Web IDE (`apps/web`).** A React and TypeScript app built around a React Flow canvas.

### What happens when you press Run

Runs are where owning the runtime pays off. Every run is a durable job, and its state is saved after each node:

![What happens when you press Run](images/run-lifecycle.png)

1. The run stores a **snapshot** of the graph revision, so editing the graph never changes a run in flight.
2. The graph is **validated** and compiled into a **plan**: execution order, parallel branches, loop regions.
3. The run becomes a **job in a database queue**, claimed by a worker under a renewable lease.
4. The **engine** runs ready nodes in parallel, checks each output against its declared port type, retries only
   transient errors and streams model tokens to the UI.
5. After every finished node it writes a **checkpoint** and appends **trace events**, with secrets redacted.

If a worker crashes, its lease expires and another worker resumes the run from its checkpoints. Finished nodes are
restored, not re-run. A node with side effects (sending an email, writing to a database) that was cut off half-way
is never repeated automatically: the run waits for a person to resume it. A Human Approval node pauses a run in a
durable *waiting* state that holds no thread and survives restarts.

### Decisions, written down

Every significant design choice is recorded as an architecture decision record (ADR) in the repository, more than
40 so far: why the IR is separate from the UI, how data and control edges behave, how secrets are delegated to
nodes, how runs recover from crashes, why third-party nodes run in isolated workers. Writing them kept the
architecture coherent as the feature list grew, and they double as documentation for contributors.

## The stack

| Layer | Technologies |
|---|---|
| **Backend** | Python 3.11, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2, SQLite (default) or PostgreSQL |
| **Frontend** | React 18, TypeScript, Vite, React Flow (`@xyflow/react`), Tailwind CSS |
| **Tooling** | uv workspaces (Python), npm workspaces (web), Ruff, pytest, Vitest, GitHub Actions |
| **Models** | OpenRouter, OpenAI, Anthropic, Gemini, Azure OpenAI, Bedrock, Mistral, Groq, DeepSeek, Together, xAI, Hugging Face, Ollama, or any OpenAI-compatible server |
| **Embeddings** | FastEmbed for local embeddings by default, plus provider embeddings |
| **Vector stores** | Qdrant, Chroma, pgvector, Pinecone, FAISS, LanceDB, Milvus, Weaviate, Elasticsearch, OpenSearch, MongoDB Atlas, Redis |
| **Documents** | pypdf, python-docx, RapidOCR on ONNX Runtime for scanned PDFs and images, boto3 for S3 |
| **Databases** | SQLite, PostgreSQL/Supabase, MySQL, SQL Server, Snowflake, Databricks, DuckDB, ClickHouse, BigQuery; sqlglot to check that generated SQL is read-only |
| **Protocols** | MCP (server and client), Server-Sent Events for live traces and streaming, OpenTelemetry (OTLP) and Prometheus |
| **Deployment** | Docker, Docker Compose, Kubernetes manifests, Google Cloud Run |

A few choices worth explaining:

- **uv workspaces.** Every package (`ir`, `runtime`, `providers` and so on) is its own installable Python package
  with its own dependencies, but one `uv sync` installs the whole workspace in editable mode. Heavy integrations,
  such as each vector database client, are optional extras.
- **httpx over vendor SDKs.** Where a service has a simple REST API (several model providers, Elasticsearch,
  Databricks, BigQuery), AgenticMind talks to it directly with httpx instead of pulling in a large SDK.
- **SQLite by default.** It means zero setup for a single user. The same code runs on PostgreSQL when you want
  several workers.
- **Tests without network calls.** Tests use deterministic fixtures and a mock model provider, so the full suite
  runs offline. Calls to live providers are opt-in.

## The features

### Build visually, or just ask

Start from a blank canvas or a template (*Agent with tools*, *Advanced RAG*, *Research team*, *Ask your
database* and more), then search the node library and drag in what you need. Or skip the canvas: describe what you
want to **Wingman**, the built-in assistant, and it builds or changes the graph, validates it and saves it as a
revision you can undo.

![Wingman building a support assistant from a description](../assets/wingman.jpg)

### Agents that really run

The Agent node supports function calling, ReAct and plan-and-execute. Agents can supervise sub-agents, each with its
own tools: knowledge search, SQL, web fetch, code execution, MCP servers and more. A Reasoning node adds strategies
such as chain of thought, self-consistency, tree and graph of thoughts, Monte Carlo tree search, Reflexion and
multi-agent debate. Every node has a *reasoning effort* setting, so you can trade thinking time for speed.

![A plan-and-execute agent: the plan, each step and its tool calls](../assets/plan.jpg)

### RAG done properly

Loaders for PDF, Office files, HTML, CSV and images (with OCR), eight chunking strategies (from fixed-size to
semantic and parent-child), hybrid keyword and vector search, reranking, query rewriting, context compression, and
answers with citations that are checked against the retrieved sources. Twelve vector databases sit behind one
interface, with scores normalised to one scale.

### Talk to your data

Semantic nodes connect to databases (PostgreSQL, MySQL, Snowflake, BigQuery, DuckDB and others) and turn questions
into SQL. Every generated query is parsed and refused unless it is read-only.

![Asking a sales database a question in plain English](../assets/sql.jpg)

### Guardrails

Input and output guards detect PII, prompt injection and policy violations, validate output against a JSON Schema,
and can repair invalid output automatically. A PII redactor removes personal data before a model ever sees it.

### See everything

Every model call, tool call, token count and cost is traced and streamed live to the IDE. Traces export to
OpenTelemetry, and metrics to Prometheus, so they fit into the monitoring you already use.

### Measure before you ship

The Evaluation Lab runs a dataset against any revision and scores it: retrieval metrics, required facts,
citations, LLM-judged correctness, latency and cost. Compare two experiments and see exactly which cases got better
or worse.

![Comparing two experiments case by case in the Evaluation Lab](../assets/evaluate.jpg)

### Ship it

![One graph, many ways to ship](images/ship.png)

- **GitHub:** push the project as a readable JSON file with full history, and pull or restore any commit as a new
  revision.
- **REST API and MCP:** call any project over HTTP (with streaming), or expose it as a tool that AI assistants and
  IDEs can call through the Model Context Protocol.
- **Triggers:** webhooks, schedules, queues, Slack, Telegram, WhatsApp and email.
- **Export:** generate a standalone FastAPI project, with OpenAPI docs, tests and a Dockerfile, that runs without
  AgenticMind.
- **Deploy:** the Deployment Center checks each target first and tells you exactly what will and will not run there.
  Docker, Kubernetes and Cloud Run produce real deployments or manifests; AWS, Azure and Vercel produce plans.

![The Deployment Center checking a Kubernetes target](../assets/deploy.jpg)

It also comes in a light theme:

![AgenticMind in the light theme](../assets/light.jpg)

## Challenges I faced, and how I solved them

Building the features was the easy part. These problems took the most thought.

### 1. Letting an AI edit the graph without breaking it

**The challenge.** I wanted Wingman to build workflows from a description. But a model writing graphs freely would
bypass everything the platform guarantees: typed ports, versioned node contracts, secret references and
validation. Early tests also showed models doing odd things, such as setting `max_tokens` to 16 for a one-word
answer, which leaves a reasoning model no room to answer at all.

**The solution.** *The model proposes, the platform decides.*
- Wingman gets the IR rules and a compact catalogue of every permitted node, and returns the **complete
  resulting graph**. That turned out to be far more reliable than asking a model for patch operations.
- The proposal goes through the **same validation pipeline as the editor**. Blocking errors are sent back to the
  model, for up to three repair attempts.
- The server normalises the result: existing nodes keep their positions, and unrealistic settings like a tiny
  `max_tokens` are raised.
- Applying a proposal saves a new **revision**, so every AI change can be undone with one click.

### 2. Agent runs that were far too slow

**The challenge.** A supervisor workflow with a researcher and an analyst took **72 seconds** to answer a simple
question. Its trace told the story:
- 45 seconds were wasted on retries. Wikipedia refused every request from the web fetch tool, and the supervisor
  re-delegated the same question in new words four times.
- Reasoning models spent seconds on hidden thinking at every step, with no way to turn it down.
- A single dropped stream failed a whole run.
- Token counts in the traces showed as `***`, because the redactor treated any key containing "token" as a
  credential.

**The solution.**
- **Permanent failures are remembered.** When a tool fails in a way retrying cannot fix, it is marked
  unavailable for the rest of the run, and a sub-agent whose tools have all failed is skipped instantly.
- **A reasoning effort setting** on every LLM, Agent and Reasoning node.
- **Retries with backoff** for dropped or failed model calls, but only before any text has streamed, so users
  never see a duplicated answer.
- **A smarter redactor** that keeps usage counts visible.

The same run went from **72 seconds to 30–43 seconds**, and to 14 seconds with low reasoning effort.

### 3. Runs lost on every restart

**The challenge.** Runs started as background tasks inside the API process. A restart, a crash or a deploy
killed every active run, and someone had to notice and start it again. Worse, some nodes have side effects:
blindly re-running a node that sends an email could send it twice.

**The solution.** Durable execution, built in two steps:
- **Checkpoints:** the engine saves each node's exact outputs as it finishes, so a run can be rebuilt without
  repeating finished work.
- **A job queue with leases:** a worker holds each run under a lease it renews every 10 seconds. When a worker
  dies, the lease expires and another worker takes over from the checkpoints.
- **A side-effect guard:** nodes declare whether they are idempotent. If a non-idempotent node was cut off
  half-way, the run waits for a person instead of guessing.

I verified it by killing a real worker process mid-run: a second worker picked the run up and finished it, and
the node that had already finished ran exactly once.

### 4. Streaming tokens across processes

**The challenge.** Token-by-token answers are what users expect. But every provider streams differently:
OpenAI-compatible APIs send tool calls in index-keyed fragments, Anthropic has its own SDK events, Gemini merges
partial responses, and Bedrock uses a binary event stream. And because a run can execute in a different worker
process from the one serving the browser, in-memory callbacks were not an option.

**The solution.** One `chat_stream` interface hides the differences: each provider has a parser that rebuilds
text, tool calls, usage and cost from its own stream format, and a provider that cannot stream simply delivers its
whole answer as one piece. Nodes report text through their context, the engine records it with the run, and the
API serves it to any client as server-sent events, whichever process is executing the run.

### 5. Running other people's code safely

**The challenge.** I wanted anyone to be able to publish node packages. When I inspected the registry, I found it
imported every installed package's entry point, so a third-party package ran its import-time code inside the API
process, with access to every secret, before it was ever refused.

**The solution.** *Never import third-party code into the platform process.* Only core packages load in-process.
Third-party nodes are installed as wheels into their own folder, inspected without being imported, and run in an
**isolated worker**: a fresh process for each call, with a scrubbed environment, its own temporary directory, a
timeout and only the permissions the user approved.

### 6. Keeping secrets out of everything

**The challenge.** API keys end up everywhere if you let them: in saved graphs, logs, traces, exported code and
GitHub commits.

**The solution.** Secrets are never values in a project, only references (`{"$secret": "OPENAI_API_KEY"}`). A node
can resolve only the secrets in its own settings, and only if it has the `credentials` permission. Resolved values
are scrubbed from traces, errors and stored outputs, and checkpoints never store them.

### 7. Twelve vector databases, twelve ideas of a "score"

**The challenge.** Every vector database reports similarity differently. Elasticsearch, OpenSearch, MongoDB,
LanceDB and Weaviate rescale scores, and Redis returns a distance. A "minimum score" setting meant something
different on every backend.

**The solution.** One contract for all twelve backends, checked by a shared test suite, and **one score scale**:
scores are recomputed from the returned vectors where an engine rescales them, so the same threshold works
everywhere.

### 8. Being honest about deployment

**The challenge.** "Deploy anywhere" is easy to promise and false in practice. A graph with a two-hour agent run,
an embedded vector database or a human approval step cannot run on every platform.

**The solution.** The Deployment Center derives the facts from the graph itself (persistent data, the slowest
node, local models, secrets, approval pauses) and checks them against each target's real limits, with each limit
taken from the vendor's documentation, such as Cloud Run's maximum request timeout. Every problem is reported as
a blocker, a warning or a note, each with a remedy, before anything is deployed.

## Limitations and what comes next

AgenticMind is young, and I would rather be clear about its edges than oversell it.

**Current limitations:**

- **Recovery is per node.** A run resumes from the last finished node. An Agent's internal model and tool steps are
  not checkpointed one by one, so an interrupted Agent starts again from its beginning (after a manual resume,
  because it may have side effects). Loop iterations are not checkpointed individually either.
- **No approval inside an agent loop.** A Human Approval node pauses the graph, but an agent cannot yet ask a person
  before one specific tool call. Approvals also have no expiry or reminders.
- **Some deployment targets are plans only.** AWS, Azure and Vercel produce deployment plans, not live deployments.
- **No reusable subgraphs.** You cannot yet package part of a graph as a component and reuse it across projects.
- **Built for one person or a small team.** There is sign-in with admin and member roles, but no real-time
  collaborative editing, no priority queues and no per-project quotas.
- **Nodes are written in Python.** The node SDK is Python-only.

**Ideas for future releases:**

- Step-level checkpoints for agents, so long agent runs resume mid-loop
- Approval before individual tool calls, with expiry and reminders
- Reusable subgraphs and a gallery of shareable components and templates
- Live deployments for more clouds
- Real-time collaboration on the canvas
- Scheduling features for larger teams: priorities, fairness and quotas
- More nodes from the community: integrations, data sources and tools

## Conclusion

I started AgenticMind because I was tired of rewriting plumbing. What I ended up learning is that the plumbing was
never the hard part of shipping an AI agent. The hard parts are knowing whether it works, seeing what it did,
changing it safely and running it reliably. A framework gives you a way to call a model. A product needs all of
that.

Owning the IR and the runtime made the rest possible. Because the graph is data, an assistant can write it, GitHub
can diff it, the evaluation lab can run any revision of it, and the compiler can turn it into a standalone app.
Because the runtime is first-party, every run is traced, checkpointed and recoverable, without relying on a
framework to expose those hooks.

AgenticMind is open source under the MIT license, and it runs on your machine in a couple of minutes:

```bash
git clone https://github.com/taeefnajib/AgenticMind.git
cd AgenticMind
uv sync && npm install
cp .env.example .env   # add a model key
npm run dev
```

- **GitHub:** https://github.com/taeefnajib/AgenticMind
- **Documentation:** https://agenticmind-docs.teemap.app

If you build AI agents, I would love for you to try it, break it and tell me what is missing. Contributions are
welcome too: new nodes, integrations, docs or bug reports. And if you find it useful, a star on GitHub helps other
people find it.

**Stop rewriting the same agent. Start shipping.**
