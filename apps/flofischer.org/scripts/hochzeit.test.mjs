import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import worker from "../worker/index.js";
import { weddingAsset } from "../worker/hochzeit.js";

const url = "https://gehirn.flofischer.org/hochzeit/";
const model = "a".repeat(24) + "/model.glb";
test("wedding viewer requires login before either binding is touched", async () => {
  const unexpected = () => assert.fail("Storage touched");
  const env = { ASSETS: { fetch: unexpected }, HOCHZEIT: { getWithMetadata: unexpected } };
  for (const name of ["", "viewer.js", "data/manifest.json", "data/" + model, "data/" + model.replace("model.glb", "1.webp")]) {
    const res = await worker.fetch(new Request(url + name), env);
    assert.equal(res.status, 401);
    assert.match(res.headers.get("WWW-Authenticate"), /^Basic /);
    assert.match(res.headers.get("Cache-Control"), /no-store/);
    assert.match(res.headers.get("X-Robots-Tag"), /noindex/);
  }
  assert.equal((await worker.fetch(new Request(url.replace("/hochzeit", "/gehirn/hochzeit")), env)).status, 404);
  const files = readdirSync(new URL("../sites/gehirn/hochzeit", import.meta.url), { recursive:true });
  assert.ok(files.every(f => !/\.(?:webp|png|glb|json)$/i.test(f)));
});

test("only viewer assets are accessible, read only and conditional", async () => {
  const get = (key, options, store = kv) => weddingAsset(new Request(url, options), store, key);
  const kv = { async getWithMetadata() {
    return { value: new Response("bytes").body, metadata: {etag:"abc"} };
  } };
  assert.equal((await get("manifest.json")).headers.get("content-type"), "application/json; charset=utf-8");
  const result = await get(model);
  assert.equal(result.headers.get("Content-Type"), "model/gltf-binary");
  assert.equal(await result.text(), "bytes");
  assert.equal(await (await get(model, {method:"HEAD"})).text(), "");
  assert.equal((await get(model, {headers:{"If-None-Match":'W/"abc"'}})).status, 304);
  assert.equal((await get(model, {method:"POST"})).status, 405);
  assert.equal((await get("layout.json")).status, 404);
  assert.equal((await get(model, {}, null)).status, 503);
});
