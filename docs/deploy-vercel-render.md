# Deploy AgenticMind: web app on Vercel, backend on Render

AgenticMind has two parts:

| Part | What it is | Where |
|---|---|---|
| Web app | The React IDE, built to static files | **Vercel** |
| Backend | The FastAPI API, the run worker, triggers and storage | **Render** (always-on container) |

## Why the backend can't run on Vercel Functions
The backend is a long-running service, and serverless functions don't provide what it needs:
- **A background worker:** runs execute in a worker that holds a lease and renews it every 10 s (ADR-0039).
  Functions only run while a request is open, and stop at their maximum duration.
- **Persistent disk:** uploaded files, embedded vector stores, the local model cache and the secrets encryption key
  live in the data directory. Vercel's filesystem is read-only apart from a temporary `/tmp`.
- **Always-on triggers:** schedules, queue pollers and mailbox pollers need a process that is always running.
- **Long live streams:** run traces and chat answers stream over Server-Sent Events for as long as a run takes.

So the backend runs on Render as one always-on Docker service with a disk and a PostgreSQL database. Vercel serves
the web app and forwards `/api/*` to Render, so the browser sees a single site.

> The Docker image also serves the web app itself. If you don't need Vercel, the Render URL alone is a complete
> AgenticMind.

## 1. Deploy the backend on Render
1. In the Render dashboard choose **New → Blueprint** and connect this GitHub repository. Render reads
   [`render.yaml`](../render.yaml), which creates:
   - `agenticmind-api`: a Docker web service built from `infra/docker/Dockerfile`, with a 10 GB disk at `/data`;
   - `agenticmind-db`: a PostgreSQL database, wired in as `AGENTICMIND_DATABASE_URL`.
2. When asked for the values marked `sync: false`, enter:
   - `AGENTICMIND_CORS_ORIGINS`: your Vercel URL, such as `https://agenticmind.vercel.app`. You can add it later
     once you know it (see step 3). Separate several URLs with commas.
   - `OPENROUTER_API_KEY` (or add another provider's key afterwards under **Environment**).
3. Wait for the deploy, then open `https://agenticmind-api.onrender.com/api/health`. If Render gave the service a
   different URL, note it for the next step.

The blueprint already sets:
- `AGENTICMIND_AUTH=required`, because a public URL must require sign-in;
- `AGENTICMIND_COOKIE_SECURE=1`, because the site is served over HTTPS;
- `PORT=8000`, the port the image listens on.

**Plans:** disks need a paid instance. Free web services sleep after 15 minutes without traffic, which would stop
the run worker and schedules, and can't have a disk. The blueprint uses a 2 GB instance because the local embedding
and OCR models need memory. Pick the database plan in the dashboard; Render's free PostgreSQL expires after 30 days.

## 2. Deploy the web app on Vercel
1. If your Render URL is not `https://agenticmind-api.onrender.com`, change the first rewrite in
   [`vercel.json`](../vercel.json) to it and push. Vercel does not expand environment variables in rewrites.
2. In Vercel choose **Add New → Project** and import this repository. Keep the **root directory** as the
   repository root: `vercel.json` sets the install command (`npm ci`), the build command (`npm run build:web`) and
   the output directory (`apps/web/dist`).
3. Deploy. Note the production URL, then make sure it is in `AGENTICMIND_CORS_ORIGINS` on Render (step 1.2) and
   redeploy the Render service if you changed it.

What `vercel.json` does:
- forwards every `/api/*` request to the Render backend;
- turns off CDN caching for those responses (`x-vercel-enable-rewrite-caching: 0`), since API answers must never be
  cached;
- serves `index.html` for every other path.

Live streams stay connected through Vercel's proxy: it closes a response only after 120 seconds without data, and
the backend sends a keep-alive every 15 seconds.

## 3. Create the admin account straight away
Open your Vercel URL. On a new workspace you see **Create the admin account**.

> Anyone who opens the site first can create it, so do this immediately after the first deploy. If you see a sign-in
> screen instead of the setup screen, someone else created the first account: delete the database in Render and
> deploy again.

Then add model keys and other secrets under **Settings → Secrets**, or as environment variables on Render.

## Optional settings
| Variable (on Render) | When |
|---|---|
| `AGENTICMIND_MCP_TOKEN` | Require a bearer token for the MCP server at `/api/mcp`. Recommended on a public URL. |
| `AGENTICMIND_MCP_ALLOWED_HOSTS` | Add your Render host (for example `agenticmind-api.onrender.com`) if MCP clients connect to it directly. |
| `AGENTICMIND_METRICS_TOKEN` | Require a bearer token for Prometheus at `/api/metrics`. |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Export run traces to an OpenTelemetry backend. |
| `AGENTICMIND_HTTP_USER_AGENT` | Identify Web Fetch requests (Wikipedia requires a contact URL). |

## Limits of this setup
- **One backend instance.** A Render disk can't be shared, so the service doesn't scale out. Separate
  `agenticmind-worker` processes need a shared data directory, which this setup doesn't have.
- **Short downtime on deploys.** With a disk attached, Render stops the old instance before starting the new one.
  Runs in progress are handed back to the queue on shutdown and continue when the new instance starts.
- **Preview deployments.** Vercel preview URLs differ from production. Add the ones you use to
  `AGENTICMIND_CORS_ORIGINS`, or sign in only on the production URL.
- **Local Docker deploys and Docker code sandboxes** from the Deployment Center don't work inside Render, which has
  no Docker daemon.

## Troubleshooting
- **Writes fail with an origin error:** the Vercel URL is missing from `AGENTICMIND_CORS_ORIGINS`, or has a trailing
  slash. Use the exact origin, such as `https://agenticmind.vercel.app`.
- **The service fails with a permission error under `/data`:** the image runs as an unprivileged user (uid 10001).
  Check the disk's mount path is `/data`, and see Render's disk documentation.
- **`/api` requests return Vercel's 404 or `ROUTER_EXTERNAL_TARGET_ERROR`:** the rewrite destination in
  `vercel.json` doesn't match your Render URL, or the backend is still starting.
