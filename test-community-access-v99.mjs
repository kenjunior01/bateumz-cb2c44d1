import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const base = process.env.VITE_SUPABASE_URL;
const anon = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const userId = process.env.TEST_USER_ID;
const sessionPath = process.env.LOVABLE_SESSION_FILE || "/root/.cache/lovable-auth/session.json";
const session = JSON.parse(readFileSync(sessionPath, "utf8"));

function findToken(value) {
  if (!value || typeof value !== "object") return null;
  if (typeof value.access_token === "string") return value.access_token;
  for (const child of Object.values(value)) {
    const found = findToken(child);
    if (found) return found;
  }
  return null;
}

const token = findToken(session);
assert(base && anon && userId && token, "test configuration is available");

const headers = {
  apikey: anon,
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
};

async function request(path, options = {}) {
  const response = await fetch(`${base}/rest/v1/${path}`, {
    ...options,
    headers: { ...headers, ...options.headers },
  });
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: response.status, body };
}

let messageId;
let joined = false;
try {
  let result = await request("community_messages?select=id,user_id&limit=100");
  assert.equal(result.status, 200, "non-member read request succeeds");
  assert.deepEqual(result.body, [], "non-member sees no community history");

  result = await request("community_memberships", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ user_id: userId }),
  });
  assert.equal(result.status, 201, "user can join");
  joined = true;

  const marker = `security-test-${Date.now()}`;
  result = await request("community_messages", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ user_id: userId, content: marker, message_type: "general" }),
  });
  assert.equal(result.status, 201, "member can post");
  messageId = result.body[0].id;

  result = await request("community_messages?select=id,content&limit=100");
  assert.equal(result.status, 200, "member read succeeds");
  assert(result.body.some((row) => row.id === messageId), "member sees community history");

  result = await request(`community_messages?id=eq.${messageId}`, { method: "DELETE" });
  assert.equal(result.status, 204, "test message removed");
  messageId = undefined;

  result = await request(`community_memberships?user_id=eq.${userId}`, { method: "DELETE" });
  assert.equal(result.status, 204, "test membership removed");
  joined = false;

  result = await request("community_messages?select=id,user_id&limit=100");
  assert.deepEqual(result.body, [], "former member no longer reads others messages");

  result = await request("community_messages", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ user_id: userId, content: marker, message_type: "general" }),
  });
  if (result.status === 201) {
    await request(`community_messages?id=eq.${result.body[0].id}`, { method: "DELETE" });
  }
  assert.equal(result.status, 403, "non-member cannot post");

  console.log("Community access: 8/8 checks passed");
} finally {
  if (messageId) await request(`community_messages?id=eq.${messageId}`, { method: "DELETE" });
  if (joined) await request(`community_memberships?user_id=eq.${userId}`, { method: "DELETE" });
}
