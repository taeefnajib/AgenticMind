# Contributing to AgenticMind

Thanks for your interest in AgenticMind! Bug reports, fixes, new nodes, docs and ideas are all welcome. This guide
explains how to set up the project, how the code is organised and what a pull request needs before it can be merged.

## Ways to contribute

- **Report a bug:** open an issue with the steps to reproduce it, what you expected, what happened, and your OS,
  Python and Node versions. A screenshot or the run's trace (**Download OpenTelemetry trace** in the Trace tab) helps a lot. Remove API keys and
  personal data first.
- **Suggest a feature:** open an issue describing the problem you want solved, not only the solution.
- **Fix something or add a feature:** for anything larger than a small fix, open an issue first so we can agree on
  the approach before you spend time on it.
- **Add a node:** see [Adding a node](#adding-a-node) below.
- **Improve the docs:** typo fixes and clearer explanations are always welcome.

## Development setup

You need Python 3.11+, [uv](https://docs.astral.sh/uv/), Node.js 20+ and, optionally, Docker.

```bash
git clone https://github.com/<your-username>/AgenticMind.git
cd AgenticMind
uv sync                 # Python workspace (all packages, editable)
npm install             # web IDE
cp .env.example .env    # add a model key if you want to run real models

npm run dev             # API on :8000 + IDE on :5173
npm run stop            # stops both
```

You don't need a model key to run the tests: they use deterministic fixtures and a mock provider.

## Project layout

AgenticMind is a monorepo: a uv workspace for Python and an npm workspace for the web IDE.

| Path | What lives there |
|---|---|
| `packages/ir` | The canonical, versioned graph IR: the architecture's source of truth |
| `packages/node-sdk` | The node contract: typed ports, manifests, config, handler context, test helpers |
| `packages/node-registry` | Node discovery through entry points, versions, trust levels |
| `packages/runtime` | The first-party execution engine, validation, traces and CLI |
| `packages/*` (others) | Providers, vector stores, compiler, deployment, evaluation, observability, sandbox, git |
| `nodes/*` | The built-in node packages: `core`, `data`, `rag`, `agents`, `semantic` |
| `apps/api` | FastAPI control plane |
| `apps/web` | React + TypeScript + React Flow IDE |
| `docs/architecture` | How each subsystem works |
| `docs/adr` | Architecture decision records |

Start with the [architecture overview](docs/architecture/overview.md).

### Dependency direction

Keep imports flowing one way:

```
ir ← node-sdk ← node-registry ← runtime ← apps/api
providers ← nodes/*
```

Core packages must not import cloud vendor SDKs, model providers, FastAPI or SQLAlchemy.

## Making a change

1. Fork the repo and create a branch from `main` (for example `fix-chat-markdown` or `node-csv-writer`).
2. Look at the existing code around your change and follow its conventions.
3. Make one focused change per pull request. Add or update tests with it.
4. Run the checks below.
5. Open a pull request.

### Checks

CI runs these on every pull request, so run them locally first:

```bash
uv run ruff check .        # Python lint (line length 120)
uv run pytest -q           # Python tests
npm run typecheck:web      # strict TypeScript check
npm run test:web           # Vitest
npm run build:web          # production build of the IDE
```

`npm test` runs the Python tests, the typecheck and the web tests in one go.

### Rules that keep the project healthy

- **Tests use fixtures and the mock provider.** Tests that call a real model or service must be opt-in, never
  part of the default run.
- **Secrets are references, never values.** A secret appears in the IR as `{"$secret": "NAME"}`. Never put a key in
  the IR, logs, traces, generated code, test fixtures or commits. Fixture secrets must not look like real keys.
  Never commit `.env`.
- **IR changes are versioned.** Never change a public schema silently. Bump the version, register a migration
  (`register_migration`), add a compatibility test, then regenerate the schema with
  `uv run python scripts/generate_schemas.py` (a test fails if you forget).
- **Diagnostic codes are a public contract.** Never rename or reuse one in `packages/runtime/.../diagnostics.py`.
  Add a new code instead.
- **Keep front end and back end type rules in sync.** If you change port type compatibility in Python, mirror it
  in `apps/web/src/lib/graph.ts` (`isCompatible`, `effectivePortType`).
- **Node manifests must be honest.** The runtime checks node outputs against the declared port types.
- **Deployment is capability-aware.** Never claim that a graph runs on a target without a capability check.
- **No fake data in place of a real feature**, unless it is a clearly labelled prototype.

### Architecture decisions

If your change makes a design decision others need to know about (a new subsystem, a new contract, a trade-off),
add an ADR in `docs/adr/`, numbered after the last one, and list it in `docs/adr/README.md`. Use the same sections
as the existing ADRs: **Status**, **Context**, **Decision** and **Consequences** (add **Verification** or **Revisit when** if useful). Update the matching page in
`docs/architecture/` and the README if users will see the change.

## Adding a node

Nodes are typed, versioned and independent of the UI. The [Node SDK guide](docs/architecture/node-sdk.md) covers
the contract, ports, config, handles, tools, secrets, errors and testing.

- **A built-in node** goes in the matching package under `nodes/` and is registered in that package's `register`
  function. Give it tests next to the others in that package's `tests/` folder.
- **A third-party node package** is a separate wheel discovered through the `agenticmind.nodes` entry point. Non-core
  nodes run in isolated workers with declared permissions. See *Building a node package* in the SDK guide and the
  example in `examples/plugins/`.

## Pull requests

A good pull request:

- explains **what** changed and **why**, and links the issue it closes;
- is small enough to review, with one concern per PR;
- includes tests, and passes CI;
- includes a screenshot or short GIF for visible UI changes, in both the light and dark theme if it affects colours;
- updates the docs when behaviour changes.

Write commit messages in the imperative mood, with a short summary line (for example
*"Export app: warn about missing files only for empty file pickers"*) and more detail in the body when needed.

## Security

Please don't report security vulnerabilities in public issues. Use GitHub's
[private vulnerability reporting](https://github.com/taeefnajib/AgenticMind/security/advisories/new) instead.

## License

AgenticMind is licensed under the [MIT License](LICENSE). By contributing, you agree that your contributions are
licensed under the same terms.
