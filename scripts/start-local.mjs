// My Launchpad — one-command full-stack local start.
// Orchestrates: prerequisites -> locked install -> seed (idempotent) ->
// dev server -> bounded readiness checks. Keeps the server alive.
// Usage: npm run start:local   (from the project directory)
// Stop: Ctrl+C (data in ./data is preserved).

import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DATA_DIR = path.join(ROOT, "data");
const SEED_FILE = path.join(DATA_DIR, "seed.json");
const PORT = Number(process.env.PORT || 3000);
const HOST = "127.0.0.1";

function log(msg) {
  console.log(`[start:local] ${msg}`);
}
function fail(msg) {
  console.error(`[start:local] ERROR: ${msg}`);
  process.exit(1);
}

function checkNode() {
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 24) fail(`Node 24 or newer is required (found ${process.version}).`);
  log(`Node ${process.version} OK`);
}

function freePort(port) {
  return new Promise((resolve) => {
    const srv = http.createServer();
    srv.once("error", () => resolve(false));
    srv.once("listening", () => srv.close(() => resolve(true)));
    srv.listen(port, HOST);
  });
}

async function pickPort() {
  for (let p = PORT; p < PORT + 20; p++) {
    if (await freePort(p)) return p;
  }
  fail(`No free port found in ${PORT}..${PORT + 19}. Stop the process using the port and retry.`);
}

function installIfNeeded() {
  if (fs.existsSync(path.join(ROOT, "node_modules", "next", "package.json"))) {
    log("Dependencies already installed — reusing node_modules.");
    return;
  }
  log("Installing locked dependencies (first run)…");
  execSync("npm ci", { cwd: ROOT, stdio: "inherit" });
  log("Install complete.");
}

function seed() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(path.join(DATA_DIR, "uploads"), { recursive: true });
  fs.mkdirSync(path.join(DATA_DIR, "metadata"), { recursive: true });
  if (fs.existsSync(SEED_FILE)) {
    const existing = JSON.parse(fs.readFileSync(SEED_FILE, "utf8"));
    log(`Seed already applied (v${existing.version}, ${existing.seededAt}) — nothing duplicated.`);
    return;
  }
  const seedDoc = {
    version: 1,
    seededAt: new Date().toISOString(),
    note: "Deterministic DEMO fixtures live in lib/demo-data.ts; this file only records that the local store was initialized.",
  };
  fs.writeFileSync(SEED_FILE, JSON.stringify(seedDoc, null, 2));
  log("Seed applied (v1).");
}

function waitReady(port, timeoutMs = 120_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      http
        .get({ host: HOST, port, path: "/api/health", timeout: 5000 }, (res) => {
          let body = "";
          res.on("data", (c) => (body += c));
          res.on("end", () => {
            if (res.statusCode === 200) {
              try {
                const h = JSON.parse(body);
                const bad = Object.entries(h.services || {}).filter(([, s]) => s.status !== "ok");
                if (bad.length === 0) return resolve(h);
                log(`Health: waiting (${bad.map(([k]) => k).join(", ")})…`);
              } catch {
                log("Health: waiting for valid JSON…");
              }
            }
            if (Date.now() - started > timeoutMs) return reject(new Error("Readiness timed out after 120s."));
            setTimeout(tick, 2000);
          });
        })
        .on("error", () => {
          if (Date.now() - started > timeoutMs) return reject(new Error("Readiness timed out after 120s."));
          setTimeout(tick, 2000);
        });
    };
    tick();
  });
}

async function main() {
  checkNode();
  installIfNeeded();
  seed();
  const port = await pickPort();
  log(`Starting dev server on http://${HOST}:${port} …`);
  const child = spawn("npx", ["next", "dev", "-p", String(port), "-H", HOST], {
    cwd: ROOT,
    stdio: "inherit",
    env: { ...process.env, PORT: String(port) },
  });
  child.on("error", (e) => fail(`Could not start Next.js: ${e.message}`));
  const shutdown = () => {
    log("Stopping owned dev server (data preserved)…");
    child.kill("SIGTERM");
    setTimeout(() => child.kill("SIGKILL"), 5000);
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  try {
    const health = await waitReady(port);
    log("READY — all services healthy:");
    for (const [name, s] of Object.entries(health.services)) log(`  ${name}: ${s.status} — ${s.detail}`);
    console.log("");
    console.log(`  Open the app:  http://${HOST}:${port}/`);
    console.log(`  Health:        http://${HOST}:${port}/api/health`);
    console.log(`  Mode:          ${health.mode} (DEMO sample data)`);
    console.log(`  Data:          ${DATA_DIR}`);
    console.log(`  Stop:          Ctrl+C — drafts and settings are kept`);
    console.log("");
  } catch (e) {
    fail(e.message);
  }
}

main();
