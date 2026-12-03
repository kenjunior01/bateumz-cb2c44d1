import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";

const AUTH_PORT = 8794;
const KART_PORT = 8795;
const children = [];

const auth = http.createServer((req, res) => {
  if (req.url !== "/auth/v1/user") {
    res.writeHead(404).end();
    return;
  }
  const token = String(req.headers.authorization || "").replace(/^Bearer /, "");
  if (token === "registered-token") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", is_anonymous: false }));
  } else if (token === "anonymous-token") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ id: "22222222-2222-2222-2222-222222222222", is_anonymous: true }));
  } else {
    res.writeHead(401, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "invalid token" }));
  }
});

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    const ready = await new Promise((resolve) => {
      const ws = new WebSocket(`ws://127.0.0.1:${KART_PORT}`);
      const timer = setTimeout(() => { ws.close(); resolve(false); }, 250);
      ws.onopen = () => { clearTimeout(timer); ws.close(); resolve(true); };
      ws.onerror = () => { clearTimeout(timer); resolve(false); };
    });
    if (ready) return;
    await wait(100);
  }
  throw new Error("Kart server did not start");
}

function handshake(accessToken) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${KART_PORT}`);
    const messages = [];
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error(`Handshake timed out: ${JSON.stringify(messages)}`));
    }, 5000);
    ws.onopen = () => {
      const message = { t: "ola", nome: "Test Player", kart: "tanque", melhorias: {} };
      if (accessToken !== undefined) message.accessToken = accessToken;
      ws.send(JSON.stringify(message));
    };
    ws.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      messages.push(message);
      if (message.t === "auth_erro" || message.t === "bemvindo") {
        clearTimeout(timer);
        ws.close();
        resolve(message);
      }
    };
    ws.onerror = () => {};
  });
}

try {
  await new Promise((resolve) => auth.listen(AUTH_PORT, "127.0.0.1", resolve));
  const server = spawn(process.execPath, ["server/kart-servidor.mjs"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(KART_PORT),
      SUPABASE_URL: `http://127.0.0.1:${AUTH_PORT}`,
      SUPABASE_ANON_KEY: "test-anon-key",
      KART_ESPERA_S: "30",
    },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  children.push(server);
  await waitForServer();

  assert.equal((await handshake(undefined)).t, "auth_erro", "missing token must be rejected");
  assert.equal((await handshake("invalid-token")).t, "auth_erro", "invalid token must be rejected");
  assert.equal((await handshake("anonymous-token")).t, "auth_erro", "anonymous account must be rejected");
  assert.equal((await handshake("registered-token")).t, "bemvindo", "registered account must join");

  console.log("Kart auth: 4/4 checks passed (missing, invalid, anonymous, registered)");
} finally {
  auth.close();
  for (const child of children) {
    try { process.kill(-child.pid, "SIGTERM"); } catch { child.kill("SIGTERM"); }
  }
}
