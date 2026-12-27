#!/usr/bin/env node
/**
 * One-command backend dev runner.
 *
 * Builds once (prisma generate + nest build) and then starts:
 *   - a non-destructive TypeScript watcher (`tsc -w -p tsconfig.build.json`)
 *   - the NestJS API (`node --watch dist/main.js`)
 *   - the BullMQ worker (`node --watch dist/worker.js`)
 *
 * Both processes are compiled by tsc (not tsx) so NestJS decorator metadata is
 * emitted and dependency injection works correctly. We intentionally avoid
 * `nest start --watch` here because it deletes `dist` on startup, which would
 * race with the worker process.
 */
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const backendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const isWindows = process.platform === "win32";
const children = [];
let shuttingDown = false;

function runOnce(command) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, { cwd: backendRoot, stdio: "inherit", shell: true });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`Command failed (${code}): ${command}`));
    });
  });
}

function pipeWithPrefix(stream, target, label) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) target.write(line ? `[${label}] ${line}\n` : "\n");
  });
  stream.on("end", () => {
    if (buffer) target.write(`[${label}] ${buffer}\n`);
  });
}

function startProcess(label, command) {
  const child = spawn(command, { cwd: backendRoot, shell: true, env: process.env });
  pipeWithPrefix(child.stdout, process.stdout, label);
  pipeWithPrefix(child.stderr, process.stderr, label);
  children.push(child);
  return child;
}

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.pid) continue;
    if (isWindows) {
      spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      child.kill("SIGTERM");
    }
  }
  setTimeout(() => process.exit(0), 400);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

try {
  console.log("→ Building backend (prisma generate + nest build)...");
  await runOnce("npm run build");

  console.log("→ Starting compiler (watch), API and worker. Press Ctrl+C to stop.\n");
  const compiler = startProcess("build", "npx tsc -w -p tsconfig.build.json --preserveWatchOutput");
  const api = startProcess("api", "node --watch dist/main.js");
  const worker = startProcess("worker", "node --watch dist/worker.js");

  compiler.on("exit", (code) => {
    if (!shuttingDown) {
      console.error(`[build] exited with code ${code}`);
      shutdown();
    }
  });
  api.on("exit", (code) => {
    if (!shuttingDown) {
      console.error(`[api] exited with code ${code}`);
      shutdown();
    }
  });
  worker.on("exit", (code) => {
    if (!shuttingDown) {
      console.error(`[worker] exited with code ${code}`);
      shutdown();
    }
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
