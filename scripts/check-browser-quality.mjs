import { spawn } from "node:child_process";
import { once } from "node:events";
import { access } from "node:fs/promises";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const entry = fileURLToPath(
  new URL("../dist/server/entry.mjs", import.meta.url),
);
await access(entry).catch(() => {
  throw new Error("Run npm run build before browser:check.");
});

// Ask the OS for a free localhost port. This never uses the owner's dev server,
// browser profile, .env file or live SMTP delivery path.
const reservation = createServer();
reservation.listen(0, "127.0.0.1");
await once(reservation, "listening");
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [entry], {
  cwd: root,
  env: {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: String(port),
    SWASTIK_ENQUIRY_MODE: "preview",
  },
  stdio: ["ignore", "ignore", "pipe"],
});
let serverError = "";
server.stderr.on("data", (chunk) => {
  serverError += chunk;
});

try {
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt++) {
    if (server.exitCode !== null)
      throw new Error(`Local preview server exited: ${serverError}`);
    try {
      ready = (await fetch(origin, { signal: AbortSignal.timeout(1000) })).ok;
    } catch {}
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!ready) throw new Error("Local browser-test server did not start.");
  for (const suite of ["layout", "interaction", "motion", "extra", "network"]) {
    console.log(`\nRunning ${suite} browser checks…`);
    const task = spawn(
      process.execPath,
      [`tests/browser/${suite}-checks.mjs`],
      {
        cwd: root,
        env: { ...process.env, BROWSER_QA_ORIGIN: origin },
        stdio: "inherit",
      },
    );
    const [code] = await once(task, "exit");
    if (code !== 0)
      throw new Error(`${suite} checks failed. See .local/browser-results/.`);
  }
  console.log(
    "\nBrowser checks passed. Reports and screenshots: .local/browser-results/",
  );
} finally {
  if (server.exitCode === null) {
    const stopped = once(server, "exit");
    server.kill("SIGTERM");
    await stopped;
  }
}
