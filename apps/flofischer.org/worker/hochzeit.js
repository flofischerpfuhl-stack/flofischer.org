// Only the small manifest is mutable. Older tabs can finish loading their own revision.
export async function weddingAsset(request, store, key) {
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const manifest = key === "manifest.json";
  if (!manifest && !/^[a-f0-9]{24}\/(?:model\.glb|[1-6]\.webp)$/.test(key)) {
    return new Response(null, { status: 404 });
  }
  try {
    const { value, metadata } = await store.getWithMetadata(key, "stream");
    if (!value) return new Response(null, { status: manifest ? 503 : 404 });
    const headers = new Headers({
      "Content-Type": manifest ? "application/json; charset=utf-8"
        : key.endsWith(".glb") ? "model/gltf-binary" : "image/webp",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Vary": "Authorization",
    });
    const tag = `"${metadata.etag}"`;
    headers.set("ETag", tag);
    const matches = (request.headers.get("If-None-Match") || "").split(",")
      .some(t => t.trim() === "*" || t.trim().replace(/^W\//, "") === tag);
    if (matches || request.method === "HEAD") {
      await value.cancel();
      return new Response(null, { status: matches ? 304 : 200, headers });
    }
    return new Response(value, { headers });
  } catch {
    return new Response(null, { status: 503, headers: { "Retry-After": "30" } });
  }
}
