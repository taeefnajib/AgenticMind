#!/usr/bin/env node
// Runs the API and the IDE together: `npm run dev` (Ctrl+C stops both) and `npm run stop` (from any terminal).
// Other ports (works in every shell): `npm run dev -- --api-port 8001 --web-port 5174`
// (or AGENTICMIND_API_PORT / AGENTICMIND_WEB_PORT). `npm run stop` stops every server `npm run dev` started.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const isWindows = process.platform === "win32";
function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}
const apiPort = arg("api-port") || process.env.AGENTICMIND_API_PORT || "8000";
const webPort = arg("web-port") || process.env.AGENTICMIND_WEB_PORT || "5173";
const stateDir = join(root, ".agenticmind");
const pidFile = join(stateDir, `dev-servers-${apiPort}-${webPort}.json`);

function killTree(pid) {
  if (isWindows) {
    spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    try {
      process.kill(-pid, "SIGTERM"); // the whole process group (children were started detached)
    } catch {
      /* already gone */
    }
  }
}

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

if (process.argv[2] === "stop") {
  const records = existsSync(stateDir) ? readdirSync(stateDir).filter((f) => /^dev-servers-.*\.json$/.test(f)) : [];
  if (records.length === 0) {
    console.log("No servers started with `npm run dev` are running.");
    process.exit(0);
  }
  for (const record of records) {
    const file = join(stateDir, record);
    const { pids } = JSON.parse(readFileSync(file, "utf8"));
    rmSync(file, { force: true }); // first, so the runner knows this stop was asked for
    for (const pid of pids) if (alive(pid)) killTree(pid);
  }
  console.log("Stopped the API and the IDE.");
  process.exit(0);
}

/** Resolves true if nothing answers on the port. Connecting (on IPv4 and IPv6 loopback) catches servers bound to
 * localhost only, which a test bind on all interfaces misses on Windows. */
function answers(host, port) {
  return new Promise((resolve) => {
    const socket = connect({ host, port: Number(port) });
    const done = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(500, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
  });
}

async function portFree(port) {
  const results = await Promise.all([answers("127.0.0.1", port), answers("::1", port)]);
  return !results.some(Boolean);
}

async function nextFree(port) {
  for (let p = Number(port) + 1; p < Number(port) + 50; p++) if (await portFree(p)) return p;
  return Number(port) + 1;
}

const busy = [];
if (!(await portFree(apiPort))) busy.push(["API", apiPort, "--api-port", await nextFree(apiPort)]);
if (!(await portFree(webPort))) busy.push(["IDE", webPort, "--web-port", await nextFree(webPort)]);
if (busy.length) {
  for (const [what, port] of busy) console.error(`Port ${port} (${what}) is already in use by another program.`);
  const flags = busy.map(([, , flag, alt]) => `${flag} ${alt}`).join(" ");
  console.error(`Stop that program, or start on other ports:  npm run dev -- ${flags}`);
  console.error("(If it is an earlier `npm run dev`, `npm run stop` stops it.)");
  process.exit(1);
}

const servers = [
  {
    name: "api",
    color: 36,
    command: `uv run uvicorn --factory agenticmind_api.main:app_factory --reload --port ${apiPort} --reload-dir apps --reload-dir packages --reload-dir nodes`,
    env: {},
  },
  {
    name: "web",
    color: 35,
    command: `npm run dev -w apps/web -- --port ${webPort} --strictPort`,
    env: { AGENTICMIND_API_URL: `http://127.0.0.1:${apiPort}` },
  },
];

let stopping = false;
const children = servers.map((s) => {
  const child = spawn(s.command, {
    cwd: root,
    shell: true,
    detached: !isWindows,
    env: { ...process.env, FORCE_COLOR: "1", ...s.env },
  });
  const prefix = `\x1b[${s.color}m[${s.name}]\x1b[0m `;
  for (const stream of [child.stdout, child.stderr]) {
    let rest = "";
    stream.on("data", (chunk) => {
      const lines = (rest + chunk.toString()).split(/\r?\n/);
      rest = lines.pop();
      for (const line of lines) process.stdout.write(prefix + line + "\n");
    });
  }
  child.on("exit", (code) => {
    if (stopping) return;
    if (!existsSync(pidFile)) {
      console.log("Stopped by `npm run stop`.");
      shutdown(0);
      return;
    }
    console.log(`${prefix}exited (${code ?? "signal"}); stopping the other server.`);
    shutdown(code ?? 1);
  });
  return child;
});

mkdirSync(dirname(pidFile), { recursive: true });
writeFileSync(pidFile, JSON.stringify({ pids: children.map((c) => c.pid) }));
console.log(`API http://127.0.0.1:${apiPort}  ·  IDE http://localhost:${webPort}  ·  Ctrl+C or \`npm run stop\` stops both`);

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const c of children) if (c.pid && alive(c.pid)) killTree(c.pid);
  rmSync(pidFile, { force: true });
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
process.on("SIGHUP", () => shutdown(0));
