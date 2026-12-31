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

export async function weddingPlan(request, store) {
  if (!store) return new Response(null, { status: 503 });
  const baseHeaders = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Vary": "Authorization",
  };

  if (request.method === "GET" || request.method === "HEAD") {
    try {
      const value = await store.get("plan.json", "text");
      if (!value) return new Response(JSON.stringify({ error: "Plan nicht initialisiert" }), { status: 404, headers: baseHeaders });
      return new Response(request.method === "HEAD" ? null : value, { status: 200, headers: baseHeaders });
    } catch {
      return new Response(JSON.stringify({ error: "Speicher vorübergehend nicht erreichbar" }), { status: 503, headers: baseHeaders });
    }
  }

  if (request.method === "PUT") {
    try {
      const text = await request.text();
      if (!text || text.length > 512 * 1024) {
        return new Response(JSON.stringify({ error: "Ungültige Größe" }), { status: 413, headers: baseHeaders });
      }
      const data = JSON.parse(text);
      if (!data || typeof data !== "object" || !Array.isArray(data.tasks) || !Array.isArray(data.people)) {
        return new Response(JSON.stringify({ error: "Ungültiges Planformat" }), { status: 400, headers: baseHeaders });
      }
      const updatedAt = new Date().toISOString();
      data.meta = { ...(data.meta || {}), updatedAt };
      const encoded = JSON.stringify(data);
      await store.put("plan.json", encoded);
      return new Response(JSON.stringify({ ok: true, updatedAt }), { status: 200, headers: baseHeaders });
    } catch {
      return new Response(JSON.stringify({ error: "Speichern fehlgeschlagen" }), { status: 400, headers: baseHeaders });
    }
  }

  return new Response(null, { status: 405, headers: { Allow: "GET, HEAD, PUT" } });
}
