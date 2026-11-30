#!/usr/bin/env node
// Runs the API and the IDE together: `npm run dev` (Ctrl+C stops both) and `npm run stop` (from any terminal).
// Ports: AGENTICMIND_API_PORT (default 8000) and AGENTICMIND_WEB_PORT (default 5173).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const isWindows = process.platform === "win32";
const apiPort = process.env.AGENTICMIND_API_PORT || "8000";
const webPort = process.env.AGENTICMIND_WEB_PORT || "5173";
const pidFile = join(root, ".agenticmind", `dev-servers-${apiPort}-${webPort}.json`);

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
  if (!existsSync(pidFile)) {
    console.log("No dev servers started with `npm run dev` are recorded.");
    process.exit(0);
  }
  const { pids } = JSON.parse(readFileSync(pidFile, "utf8"));
  rmSync(pidFile, { force: true }); // first, so the runner knows this stop was asked for
  for (const pid of pids) if (alive(pid)) killTree(pid);
  console.log("Stopped the API and the IDE.");
  process.exit(0);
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
