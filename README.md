<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo-light.png">
    <img alt="AgenticMind" src="docs/assets/logo-light.png" width="440">
  </picture>
</p>

<p align="center">
  <b>Build, run, evaluate and ship AI agents visually, on your own machine.</b><br>
  An open-source visual AI engineering platform: wire agents, RAG, tools and guardrails on a canvas, run them in a
  real runtime with full traces, measure quality, and export a standalone app.
</p>

<p align="center">
  <a href="https://github.com/taeefnajib/AgenticMind/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/taeefnajib/AgenticMind/actions/workflows/ci.yml/badge.svg"></a>
  <a href="#quick-start"><img alt="Python 3.11+" src="https://img.shields.io/badge/python-3.11%2B-3776AB?logo=python&logoColor=white"></a>
  <a href="#quick-start"><img alt="React 18" src="https://img.shields.io/badge/react-18-61DAFB?logo=react&logoColor=black"></a>
  <a href="https://fastapi.tiangolo.com"><img alt="FastAPI" src="https://img.shields.io/badge/backend-FastAPI-009688?logo=fastapi&logoColor=white"></a>
  <a href="#model-providers"><img alt="Any model" src="https://img.shields.io/badge/models-OpenRouter%20%7C%20OpenAI%20%7C%20Anthropic%20%7C%20Gemini%20%7C%20Ollama-8A1DFC"></a>
  <a href="#accounts-and-sign-in"><img alt="Local-first, no sign-in" src="https://img.shields.io/badge/local--first-no%20sign--in%20needed-2ea44f"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-blue"></a>
  <a href="https://github.com/taeefnajib/AgenticMind/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/taeefnajib/AgenticMind?style=flat&logo=github"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#using-agenticmind">Guide</a> ·
  <a href="docs/adr/">Design decisions</a>
</p>

<p align="center">
  <img alt="Asking Wingman to build a support assistant, then chatting with the workflow it built" src="docs/assets/demo.gif" width="100%">
</p>

---

## Features

- **Wingman builds workflows for you.** Describe what you want ("classify the message, redact personal data, answer
  with an LLM") and Wingman, the built-in assistant, builds or changes the graph, validates it and saves it as a
  revision you can undo.
- **Agents that really run.** Function calling, ReAct or plan-and-execute; supervisors with sub-agents; tools for
  your documents, databases, the web, code, MCP servers and more. Every model call and tool call is traced.
- **Reasoning strategies.** Chain of thought, self-consistency, tree and graph of thoughts, Monte Carlo tree search,
  Reflexion, multi-agent debate, mixture of agents and more, as one node.
- **RAG done properly.** Loaders for PDF, Office, HTML, CSV and OCR; eight chunking strategies; hybrid search,
  reranking and context compression; answers with verified citations; 12 vector databases.
- **Any model.** OpenRouter, OpenAI, Anthropic, Gemini, Azure OpenAI, Bedrock, Mistral, Groq, DeepSeek, Together,
  xAI, Hugging Face, Ollama or any OpenAI-compatible server, with streaming and per-node reasoning effort.
- **Guardrails.** Input and output guards (PII, prompt injection, JSON Schema, policy rules judged by a model,
  automatic repair) and a PII redactor.
- **Measure quality.** The Evaluation Lab runs datasets against any revision and compares experiments case by case:
  retrieval metrics, required facts, citations, LLM-judge correctness, latency and cost.
- **Production features.** Triggers (webhooks, schedules, queues, Slack, Telegram, WhatsApp, email), durable runs
  that resume after a crash, human approvals, memory, OpenTelemetry traces and Prometheus metrics, MCP server and
  client, sandboxed code execution, GitHub version control.
- **Ship it.** Export a standalone FastAPI app (OpenAPI, tests, Dockerfile) or deploy with capability checks for
  Docker, Kubernetes, Cloud Run, AWS, Azure and Vercel.
- **Yours.** Open source (MIT), runs locally, sign-in off by default, secrets referenced by name and never stored
  in projects, traces or exports. Light and dark themes.

## Screenshots

<table>
  <tr>
    <td width="50%"><img alt="An agent answering from an employee handbook, with its tool calls" src="docs/assets/chat.jpg"><br><sub><b>Agents.</b> An agent searches the handbook and calculates; every tool call is shown.</sub></td>
    <td width="50%"><img alt="Wingman building a workflow from a description" src="docs/assets/wingman.jpg"><br><sub><b>Wingman.</b> Describe a workflow; Wingman builds, validates and saves it as an undoable revision.</sub></td>
  </tr>
  <tr>
    <td><img alt="A plan-and-execute multi-agent workflow after a run" src="docs/assets/plan.jpg"><br><sub><b>Multi-agent.</b> A planner splits the goal, worker agents run in a loop, a synthesizer writes the answer.</sub></td>
    <td><img alt="Asking a database a question in plain language" src="docs/assets/sql.jpg"><br><sub><b>Ask your database.</b> Plain-language questions become read-only SQL grounded in the schema.</sub></td>
  </tr>
  <tr>
    <td><img alt="Comparing two evaluations in the Evaluation Lab" src="docs/assets/evaluate.jpg"><br><sub><b>Evaluation Lab.</b> Compare two experiments metric by metric and case by case.</sub></td>
    <td><img alt="The Deployment Center checking a Kubernetes target" src="docs/assets/deploy.jpg"><br><sub><b>Deploy.</b> Capability checks per target, a reviewable plan, then deploy or generate the files.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img alt="The IDE in the light theme" src="docs/assets/light.jpg"><br><sub><b>Light theme.</b> Both themes are first-class.</sub></td>
  </tr>
</table>

---

## Quick start

| Tool | Version | Purpose |
|------|---------|---------|
| **Python** | 3.11 or newer | Backend and runtime |
| **[uv](https://docs.astral.sh/uv/)** | Latest | Python package manager |
| **Node.js** | 20 or newer | Web IDE toolchain |
| **Docker** | Optional | Sandboxed code execution, self-hosting |

```bash
git clone https://github.com/taeefnajib/AgenticMind.git
cd AgenticMind
uv sync                 # Python workspace (all packages, editable)
npm install             # web IDE
cp .env.example .env    # then add a model key, e.g. OPENROUTER_API_KEY=...

npm run dev             # API on http://127.0.0.1:8000 + IDE on http://localhost:5173, one terminal
npm run stop            # stops both (or press Ctrl+C in the dev terminal)
```

Open http://localhost:5173. On first launch a *Hello pipeline* project is created: edit the *Run inputs* tab and
press **Run**. Then click the ✨ button in the bottom-right corner and ask Wingman to build something.

`npm run dev:api` / `npm run dev:web` still start each server on its own. If a port is taken by another program,
`npm run dev` says so and suggests a free one: `npm run dev -- --web-port 5174` (also `--api-port`).

---

## Using AgenticMind

### Templates to try

Every template is under **New**. A few to start with:

- **Document ingestion.** Select **Load documents**, upload `examples/data/employee-handbook.md` (or any PDF, Word,
  Excel, PowerPoint, EPUB, Markdown, HTML, CSV/TSV, JSON/JSONL, XML or YAML file), **Run**, then browse the chunks
  with their sections and offsets in the **Output** tab.
- **RAG retrieval.** Upload a file in **Load documents**, pick **Run → Index report** in the toolbar and run (the
  first run downloads the local embedding model once, ~65 MB). Then pick **Run → Results**, type a question in
  **Run inputs** and run again to see the most relevant chunks with similarity scores.
- **RAG answers with citations.** With `OPENROUTER_API_KEY` in `.env`, upload a file, run **Run → Index report**,
  then ask in the **Chat** tab. Answers cite their sources; click a citation number to see the source.
- **Agent with tools.** Upload a file, run **Run → Index report**, then ask in **Chat**, e.g. *"How many leave days
  do 3 employees get in total?"*. The agent decides when to search the documents, calculate or check the date;
  expand *Used N tool calls* to see every step.
- **Ticket triage.** A Loop processes each ticket, a Router sends it down the billing / technical / default route
  and Loop End collects the replies (nodes show "ran ×N"). Set the Router's mode to *llm* to let the model classify.
- **Assistant with memory.** It remembers the conversation; tick *Remember facts I share* to let it save facts for
  future chats (**New chat** starts fresh). Review and delete everything in the **Memory** tab.
- **Draft and approve.** The model writes a draft and the run pauses (nothing keeps running, and it survives a
  server restart). Open **Approvals**, edit the text if you like and approve, or reject with a reason; the run
  continues from its checkpoint.
- **Advanced RAG** chains Query Rewriter → Hybrid Search (vectors + BM25 keywords) → Reranker (local
  cross-encoder) → Context Compressor before answering with citations.
- **Ask your database.** Upload `examples/data/sales.sqlite` and ask in **Chat**; every answer shows its SQL, which
  runs read-only. See [docs/architecture/semantic.md](docs/architecture/semantic.md).
- **Describe an image (vision).** Upload a picture in **Run inputs** (or attach one in **Chat**) and ask about it.
- **Multi-agent:** *Research team* (supervisor delegating to sub-agents), *Plan and execute* (planner + parallel
  workers + synthesizer) and *Write with a critic* (revise until a critic passes).

### Wingman, the workflow assistant

Click the ✨ **Build with Wingman** button in the bottom-right corner and describe what you want (e.g. "take any
question and answer yes or no"). Wingman builds or changes the graph in the selected project, validates it, saves
it as a new revision and offers **Undo**. It uses `OPENROUTER_API_KEY` by default; choose another provider and model
under avatar → **Settings** → *Wingman*. See ADR-0022.

### Agents and reasoning

The **Agent** node runs as native function calling (parallel tool calls), **ReAct** (visible thoughts) or
**plan-and-execute**. Give it tools (knowledge search, calculator, date and time, web fetch, SQL, code interpreter,
memory, MCP servers) or **Sub-agents** to delegate to. The **Reasoning** node answers with chain of thought /
self-consistency, task decomposition, tree of thoughts, graph of thoughts, Monte Carlo tree search or backtracking,
self-refine, Reflexion, multi-agent debate, mixture of agents, step-back prompting or program of thought (template
*Think it through*). **Tool Router** sends a request to the best tool and **Tool Chain** runs tools in sequence. See
ADR-0029 and ADR-0030.

For everyday text tasks, the **Classifier** labels text (single or multi-label, with confidence; each label is a
branch) and the **Summarizer** handles long text or documents with stuff, map-reduce or refine (template *Classify
and summarise feedback*).

### Speed and streaming

LLM and Agent nodes stream text as it is written: the Chat panel types answers out live, run event streams carry
`token` events, and `POST /api/projects/{id}/runs/stream` starts a run and streams tokens, then the result, in one
call (ADR-0040). Set **Reasoning effort** (advanced settings) on LLM, Agent, Sub-agent and Reasoning nodes to trade
thinking time for speed per node; a tool that fails permanently (e.g. a site refusing bots) is not retried by any
agent in the same run, and transient provider errors are retried automatically (ADR-0041).

### RAG and data

- **Chunking.** The **Chunker** offers recursive, fixed, sentence, markdown, layout-aware, semantic,
  whole-document and parent-child strategies; pair parent-child with the **Parent Expander** after retrieval
  (template *RAG with parent-child chunks*). Turn on `pdf_layout` in the loaders to turn PDF headings into
  structure. See ADR-0027.
- **Vector databases.** The **Vector Store** node supports Qdrant (default, embedded), Chroma, FAISS and LanceDB on
  this machine, and Milvus/Zilliz, Weaviate, Elasticsearch, OpenSearch, MongoDB Atlas, Redis, pgvector and Pinecone
  as servers or cloud services. See ADR-0028.
- **Your data.** The **Database Connector** speaks PostgreSQL (incl. Supabase, Neon), MySQL/MariaDB, SQL Server,
  Snowflake, Databricks, DuckDB, ClickHouse and BigQuery; the **S3 Loader** reads documents from S3 or
  S3-compatible storage. Add passwords and tokens under avatar → **Settings** → *Secrets* (encrypted, never shown
  again) and refer to them by name in node settings. See ADR-0026.
- **Images.** The LLM node sends images to vision models; the **OCR** node and the Document Loader read text from
  images and scanned PDFs with open-source RapidOCR, locally. See ADR-0025.
- **NVIDIA Auto Ontology.** With an Auto Ontology deployment, *Ask Auto Ontology* asks questions through its semantic
  layer (business terms, measures, relationships); see
  [docs/architecture/auto-ontology.md](docs/architecture/auto-ontology.md).

### Model providers

Every model node can use **OpenRouter** (one key, many models), the providers' own APIs (**OpenAI**, **Anthropic**
(official SDK, prompt caching, thinking kept across tool calls), **Google Gemini**, **Azure OpenAI**, **Amazon
Bedrock**, **Mistral**, **Groq**, **DeepSeek**, **Together**, **xAI**), **Hugging Face**, local **Ollama** or any
OpenAI-compatible server. Put the key in `.env` or Settings → Secrets under the provider's usual name (e.g.
`ANTHROPIC_API_KEY`). To use different models for different tasks, add a **Model Router** node: it sends each
request to a route (e.g. code → a coding model, quick questions → a cheap model) chosen by keywords, a small
classifier model, or both. See ADR-0024 and ADR-0036.

### Guardrails

The **Input Guard** checks user input before a model sees it (length, PII redaction or blocking, prompt-injection
detection, banned words and patterns, allowed/denied topics) and takes a `passed` or `blocked` branch; the **Output
Guard** checks model output (JSON / JSON Schema, required and blocked patterns, PII and credential leaks, policy
rules judged by a model) and can ask the model to **repair** a failing output; the **PII Redactor** redacts personal
data anywhere in a graph (template *Guarded assistant*). See ADR-0031.

### MCP (Model Context Protocol)

The **MCP Server** tool node connects to any MCP server (a local command over stdio, or a Streamable HTTP URL with a
bearer token) and gives an Agent all of its tools; **MCP Call** calls one tool directly. The other way round, tick
**Expose as MCP tool** in a project's panel and save: MCP clients (Claude, Cursor, other agents) can then call the
workflow at `http://localhost:8000/api/mcp`, its Manual Inputs being the tool's arguments (set
`AGENTICMIND_MCP_TOKEN` to require a bearer token). `agenticmind mcp-serve graph.json` serves graph files over stdio.
Template *Agent with MCP tools*. See ADR-0033.

### Code execution

The **Code** node runs Python or JavaScript on the connected value (`inputs`; set `result` / `return` it), and the
**Code Interpreter Tool** lets an Agent write and run code and fix it from the traceback. Code runs in a **Docker**
container by default (no network, read-only, memory/CPU/process limits, unprivileged), so start Docker; for trusted
code on your own machine `AGENTICMIND_SANDBOX=process` runs a local interpreter instead (not a security boundary).
Template *Analyse data with code*. See ADR-0034.

### Triggers

**Webhook Trigger** (token or HMAC protected; can wait and return the outputs), **Schedule Trigger** (cron with a
time zone, or every N minutes), **Queue Trigger** (Redis Streams, Amazon SQS) and **Chat Trigger** (Slack, Telegram,
WhatsApp, email), which replies with a run output. Tick *Enabled* and save: the latest saved revision listens, and
the node's Trigger panel shows its URL, status and setup steps. Chat platforms need a public HTTPS URL (a tunnel
when running locally). Template *Chat bot*. See ADR-0035.

### Evaluation

**Evaluate** opens the Evaluation Lab. Import `examples/datasets/employee-handbook-qa.json`, run it against the
current graph, change the graph, run again and compare (recall, MRR, required facts, citations, LLM-judge
correctness, latency, cost). See [docs/architecture/evaluation.md](docs/architecture/evaluation.md).

### Observability

Every finished run is exported as an **OpenTelemetry** trace (run, node, model and tool-call spans with GenAI
attributes) to any OTLP endpoint, e.g. an OTel Collector, Jaeger, Grafana Tempo, Honeycomb, Datadog, Langfuse or
Arize Phoenix. Set the standard `OTEL_EXPORTER_OTLP_ENDPOINT` / `OTEL_EXPORTER_OTLP_HEADERS`, or use Settings →
Observability. Prometheus can scrape `/api/metrics`, and the Trace tab downloads a run as OTLP/JSON. See ADR-0037.

### Durable runs

Runs go through a database job queue and are executed by workers holding renewable leases. If the server or a
worker stops mid-run, another worker (or the restarted server) **resumes the run from its checkpoints** without
repeating finished nodes; a side-effecting node that was mid-flight waits for a manual resume instead. Scale out
with `agenticmind-worker` processes on a shared PostgreSQL database
(`docker compose --profile postgres --profile workers up --scale worker=3`). See [Reliability](docs/architecture/reliability.md)
for how run state, checkpoints and recovery work.

### Version control with GitHub

Link a project to a GitHub repository in its panel (*GitHub*). **Push** writes one commit with the canonical,
diff-friendly `project.agenticmind.json`, a README and optionally the exported app; **Pull**, **History** and
**Restore** bring any commit back as a new revision, and auto-push can commit every save. Pushes never rewrite
history and stop when someone changed the file on GitHub. Needs a token with *Contents: read and write* in the
`GITHUB_TOKEN` secret. See ADR-0038.

### Export and deploy

**Export app** generates a standalone FastAPI project (endpoints from your inputs/outputs, OpenAPI, tests,
Dockerfile, the AgenticMind runtime vendored in); see [docs/architecture/compiler.md](docs/architecture/compiler.md).
**Deploy** checks the project against Local Docker, a Docker server, Kubernetes, Cloud Run, AWS, Azure and Vercel,
shows the plan, and after you confirm deploys locally (opt-in) or generates the files; history keeps health and
rollback. See [docs/architecture/deployment.md](docs/architecture/deployment.md).

### Projects and plugins

Avatar → **My projects** lists every saved project; deleting one asks you to type `DELETE` first. To add
third-party nodes, build a package with `agenticmind-node new|validate|test|pack` (see
`examples/plugins/acme-text-nodes`), then Node library → **Node packages…** → install the wheel and approve its
permissions. Package nodes run in isolated worker processes. See
[docs/architecture/node-sdk.md](docs/architecture/node-sdk.md) and ADR-0021.

---

## Configuration

### Accounts and sign-in

Sign-in is **off by default**: AgenticMind runs as a single local user, so keep the server on your machine (the dev
servers and `compose.yaml` listen on localhost only). To share a server with other people or machines, set
`AGENTICMIND_AUTH=required`: the IDE then asks you to create the admin account first, and admins add more people
under avatar → **Settings** → *People* (members build and run workflows; admins also manage people, workspace
settings and node packages). See ADR-0023 and ADR-0032.

### API keys and settings (`.env`)

The API loads a `.env` file from the directory it starts in (the repo root for `npm run dev`). Copy `.env.example`
to `.env` (git-ignored) and fill in what you need, e.g. `OPENROUTER_API_KEY=...`. Restart the API after editing. In
node configs, refer to a key by name (`$secret` → `OPENROUTER_API_KEY`); the value is resolved at run time and never
stored in projects, traces or exports.

Agents' **Web Fetch** tool identifies itself as `AgenticMind-WebFetch/0.1`. Many sites (Wikipedia among them) only
answer automated clients whose User-Agent includes contact details, so set your own, e.g.
`AGENTICMIND_HTTP_USER_AGENT=MyAgents/1.0 (https://example.org; you@example.org)`.

### Self-hosted (Docker)

```bash
docker compose up --build     # http://localhost:8000 — API + built IDE in one container, SQLite volume
```

### Vercel and Render

Serve the web app from Vercel and run the backend as an always-on Docker service on Render with a disk and
PostgreSQL: `vercel.json` and `render.yaml` are included. See [docs/deploy-vercel-render.md](docs/deploy-vercel-render.md).

### CLI (no UI, no server)

```bash
uv run agenticmind nodes
uv run agenticmind validate apps/api/src/agenticmind_api/templates/hello-pipeline.json
uv run agenticmind run apps/api/src/agenticmind_api/templates/hello-pipeline.json -i name=Ada --events
uv run agenticmind schema > ir.schema.json
```

---

## Development

| Command | What it does |
|---|---|
| `npm test` | Python tests + web typecheck + web unit tests |
| `uv run pytest -q` | Python tests (IR, SDK, registry, runtime, nodes, API) |
| `npm run typecheck:web` / `npm run test:web` | Strict TS check / Vitest |
| `npm run build:web` | Production build of the IDE |
| `uv run ruff check .` | Lint Python |
| `uv run python scripts/generate_schemas.py` | Regenerate the published IR JSON Schema after model changes |
| `uv run python scripts/build_logo.py` | Regenerate the logo, favicons and app icons from the vector definition |

### Architecture

The visual graph is the editable source of truth. It is stored as a **canonical, versioned IR** and executed by a
**first-party runtime**; frameworks plug in as adapters, never as the platform's data model, so you keep your
architecture and your code.

```
apps/
  api/            FastAPI control plane (projects, revisions, validation, runs, SSE traces, export)
  web/            React + TypeScript + React Flow visual IDE
packages/
  ir/             canonical IR: Pydantic models, JSON Schema, deterministic serialization, migrations
  node-sdk/       node contract: typed ports, manifests, config, handler/context, test helpers
  node-registry/  discovery via entry points, versions, trust levels
  runtime/        first-party engine: validation pipeline, execution planning, scheduler, traces, CLI
  providers/      model + embedding provider adapters
  vectorstores/   vector store adapters
  compiler/       export: standalone FastAPI app generation
  deployment/     deployment targets, capability checks, plans
  plugins/        third-party node packages: install, permissions, isolated workers
  evaluation/     datasets, evaluators, experiment comparison
  observability/  OpenTelemetry export and metrics
  sandbox/        isolated code execution
  git/            GitHub version control
nodes/
  core/           inputs, transforms, control flow, LLM, guardrails, triggers, outputs
  data/           document loaders, cleaning, OCR, S3
  rag/            chunking, embeddings, vector stores, retrieval, citations
  agents/         Agent, sub-agents, reasoning, tools, MCP
  semantic/       databases, NL-to-SQL, Auto Ontology
examples/         sample documents, datasets and a plugin package
docs/             architecture, roadmap, ADRs
infra/docker/     container build
```

### Documentation

- [Architecture overview](docs/architecture/overview.md): subsystem boundaries and dependency direction
- [IR v1](docs/architecture/ir-v1.md): graph schema and examples
- [Runtime](docs/architecture/runtime.md): execution semantics, lifecycle, events, error codes
- [Node SDK](docs/architecture/node-sdk.md): authoring and testing nodes
- [Reliability](docs/architecture/reliability.md): run state, checkpoints, crash recovery and human-in-the-loop
- [ADRs](docs/adr/): architecture decisions
- [Contributing](CONTRIBUTING.md): setup, checks and pull request guidelines

## License

MIT, see [LICENSE](LICENSE).
