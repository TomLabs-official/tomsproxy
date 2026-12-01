import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createProxyServer } from "../src/server.js";

const server = createProxyServer();
let origin;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  });
});

test("serves the home page, terms page, and health status", async () => {
  const [home, terms, health] = await Promise.all([
    fetch(origin),
    fetch(`${origin}/terms.html`),
    fetch(`${origin}/health`),
  ]);

  const homeHtml = await home.text();
  const termsHtml = await terms.text();
  assert.equal(home.status, 200);
  assert.match(homeHtml, /Tom's Proxy/);
  assert.match(homeHtml, /A Tom Labs production/);
  assert.equal(terms.status, 200);
  assert.match(termsHtml, /please don't sue me/i);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });
});

test("serves the Ultraviolet and transport browser assets", async () => {
  for (const path of [
    "/uv/uv.sw.js",
    "/uv/sw.js",
    "/uv/uv.bundle.js",
    "/uv/uv.config.js",
    "/baremux/worker.js",
    "/baremux/index.js",
    "/epoxy/index.mjs",
  ]) {
    const response = await fetch(`${origin}${path}`);
    assert.equal(response.status, 200, `${path} should be available`);
  }
});
