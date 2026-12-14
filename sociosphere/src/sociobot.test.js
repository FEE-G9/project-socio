import {test} from "vitest";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createSocioBotHandler } from "../server/sociobot.js";

async function request(handler, body, options = {}) {
  const req = Readable.from([JSON.stringify(body)]);
  req.method = options.method || "POST";
  req.headers = { host: "localhost:5173", origin: options.origin || "http://localhost:5173", "content-type": "application/json" };
  req.socket = { remoteAddress: "127.0.0.1" };
  const result = {};
  const res = { writeHead(status) { result.status = status; }, end(data) { result.body = JSON.parse(data); } };
  await handler(req, res);
  return result;
}

test("forwards a grounded request to Gemini without returning the key", async () => {
  let sent;
  const handler = createSocioBotHandler({ apiKey: "test-secret", model: "test-model", fetchImpl: async (url, options) => {
    sent = { url, options, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: "Open the dashboard." }] } }] }) };
  } });
  const result = await request(handler, { question: "Where are my reports?", context: { reports: [] } });
  assert.equal(result.status, 200);
  assert.equal(result.body.answer, "Open the dashboard.");
  assert.equal(sent.options.headers["x-goog-api-key"], "test-secret");
  assert.match(sent.url, /test-model:generateContent/);
  assert.match(sent.body.contents[0].parts[0].text, /Where are my reports/);
  assert.doesNotMatch(JSON.stringify(result), /test-secret/);
});

test("missing key, cross-origin requests and upstream failures are handled safely", async () => {
  assert.equal((await request(createSocioBotHandler({}), { question: "Hi", context: {} })).status, 503);
  const handler = createSocioBotHandler({ apiKey: "test-secret", fetchImpl: async () => ({ ok: false }) });
  assert.equal((await request(handler, { question: "Hi", context: {} }, { origin: "https://example.com" })).status, 403);
  const result = await request(handler, { question: "Hi", context: {} });
  assert.equal(result.status, 502);
  assert.doesNotMatch(JSON.stringify(result), /test-secret/);
});