import { weddingAsset, weddingPlan } from "./hochzeit.js";
import { mockupName } from "./mockups.js";
import { fetchGameModel } from "./game-models.js";
import { GAME_ASSET_VERSION } from "./game-asset-version.js";

const PROJECTS_PREVIEW = "https://bergwork.app/demo/projects/";

/**
 * Host-based static routing for flofischer.org
 *
 *   flofischer.org / www.flofischer.org → /root/*
 *   seele.flofischer.org                → /seele/*
 *   gehirn.flofischer.org               → /gehirn/*
 *
 * Global: /shared/* is never site-prefixed.
 * Dev:    /__seele, /__gehirn, /__root path prefixes + ?__site=
 */

function siteFromHost(hostname) {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  if (host.startsWith("seele.")) return "seele";
  if (host.startsWith("gehirn.")) return "gehirn";
  return "root";
}

async function fetchAsset(env, origin, assetPath) {
  const url = new URL(assetPath, origin);
  return env.ASSETS.fetch(url);
}

async function tryPaths(env, origin, paths) {
  for (const p of paths) {
    const res = await fetchAsset(env, origin, p);
    if (res.status !== 404) return res;
  }
  return null;
}

function candidatePaths(site, pathname) {
  let path = pathname;
  if (path === "/" || path === "") path = "/index.html";
  else if (path.endsWith("/")) path = `${path}index.html`;

  const out = [`/${site}${path}`];

  // Bare paths without extension → try .html and /index.html
  if (!/\.[a-zA-Z0-9]+$/.test(path)) {
    out.push(`/${site}${path}.html`);
    out.push(`/${site}${path}/index.html`);
  }

  return out;
}

function withSiteHeaders(response, pathname, encodeBody = "automatic", immutableGameAsset = false) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  const mockup = mockupName(pathname);
  if (mockup) {
    // Unlisted mockups (worker/mockups.js): reachable only by link, never indexed.
    // The Fernwork QR reader mockup needs the camera.
    headers.set("X-Robots-Tag", "noindex, nofollow");
    if (mockup === "progress") {
      headers.set("Cache-Control", "private, no-store");
      headers.set("Referrer-Policy", "no-referrer");
    }
    if (mockup === "mueller" || mockup === "hochzeit") {
      headers.set("Cache-Control", pathname === "/hochzeit/api/plan" ? "private, no-store" : "private, no-cache");
      headers.set("Referrer-Policy", "no-referrer");
    }
    if (mockup === "projects") {
      headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
      headers.set("Referrer-Policy", "no-referrer");
    }
    const camera = mockup === "fernwork" ? "camera=(self)" : "camera=()";
    headers.set("Permissions-Policy", `${camera}, microphone=(), geolocation=()`);
  } else {
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  }

  if (pathname.endsWith("/sw.js") || pathname === "/sw.js") {
    headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
    headers.set("Service-Worker-Allowed", "/");
    headers.set("Content-Type", "text/javascript; charset=utf-8");
  } else if (pathname.endsWith(".webmanifest")) {
    headers.set("Content-Type", "application/manifest+json; charset=utf-8");
    headers.set("Cache-Control", "public, max-age=3600");
  }

  if (mockup === "games") {
    const cache = immutableGameAsset && (response.ok || response.status === 304)
      ? "public, max-age=31536000, immutable"
      : "no-cache, must-revalidate";
    headers.set("Cache-Control", `${cache}${encodeBody === "manual" ? ", no-transform" : ""}`);
    headers.set("Referrer-Policy", "no-referrer");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
    encodeBody,
  });
}

// Mockups behind a simple shared password (HTTP Basic, any user name). Only the SHA-256 of the password is stored.
const PASSWORD_SHA256 = {
  mueller: "6647a187d9f708818d0acd116133383cae0ad23532e3194f4dcfdb386a486259", // Stefan Müller Vermessung website draft
  progress: "7a0a5b5513322d0c7ca9af125d0e5708f2e473dba6f8652564f86ee1856693ba", // project status board (Gehirn Progress), data maintained by the PLANNER thread
};

async function passwordOk(request, hash) {
  const auth = request.headers.get("Authorization") || "";
  const m = auth.match(/^Basic\s+(.+)$/i);
  if (!m) return false;
  let decoded;
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)));
  } catch {
    return false;
  }
  const password = decoded.slice(decoded.indexOf(":") + 1);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === hash;
}

export async function progressSnapshot(request, storage) {
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  try {
    const current = await storage?.get("current", "text");
    if (current) return new Response(request.method === "HEAD" ? null : current, {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  } catch {
    // Never serve an outdated static copy when the store is unavailable.
  }
  return new Response(null, { status: 503, headers: { "Retry-After": "60" } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let pathname = url.pathname;

    if (url.hostname.toLowerCase() === "www.flofischer.org") {
      url.hostname = "flofischer.org";
      return Response.redirect(url.toString(), 308);
    }

    // Path-prefix overrides for local preview
    let site = siteFromHost(url.hostname);
    if (url.searchParams.has("__site")) {
      const s = url.searchParams.get("__site");
      if (s === "seele" || s === "gehirn" || s === "root") site = s;
    }

    const prefixMatch = pathname.match(/^\/__(seele|gehirn|root)(\/.*)?$/);
    if (prefixMatch) {
      site = prefixMatch[1];
      pathname = prefixMatch[2] || "/";
    }

    // Never serve the internal static-assets path, including on the other hosts.
    if (/^\/gehirn\/hochzeit(?:\/|$)/.test(pathname)) return new Response(null, { status: 404 });
    const section = pathname.split("/")[1];
    const wedding = site === "gehirn" && section === "hochzeit";
    const locked = site === "gehirn" ? PASSWORD_SHA256[wedding ? "progress" : section] : null;
    if (wedding && !locked) return new Response(null, { status: 503 });
    if (locked && !(await passwordOk(request, locked))) {
      return new Response("Passwort erforderlich", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Entwurf", charset="UTF-8"',
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }

    if (wedding) {
      if (pathname === "/hochzeit" || pathname === "/hochzeit/plan") {
        url.pathname += "/";
        return withSiteHeaders(Response.redirect(url.toString(), 308), pathname);
      }
      if (pathname === "/hochzeit/api/plan") {
        const response = await weddingPlan(request, env.HOCHZEIT);
        return withSiteHeaders(response, pathname);
      }
      if (pathname.startsWith("/hochzeit/data/")) {
        const response = await weddingAsset(request, env.HOCHZEIT, pathname.slice("/hochzeit/data/".length));
        return withSiteHeaders(response, pathname);
      }
    }

    // Publish only the UI as assets. Read the private snapshot after authentication.
    if (site === "gehirn" && pathname === "/progress/brett.json") {
      const response = await progressSnapshot(request, locked && env.PROGRESS);
      return withSiteHeaders(response, pathname);
    }

    // The berg:work Projects web preview moved to bergwork.app (built there from the Fernwork monorepo). The old copy
    // stays in sites/gehirn/projects/ but is no longer served: every /projects address leads to the new one, the query
    // kept (?seed=neu); browsers keep the #route across the redirect.
    if (site === "gehirn" && /^\/projects(?:\/|$)/.test(pathname)) {
      const headers = new Headers({
        Location: `${PROJECTS_PREVIEW}${url.search}`,
        "Cache-Control": "no-cache",
        "X-Robots-Tag": "noindex, nofollow",
        "Referrer-Policy": "no-referrer",
      });
      return new Response(null, { status: 302, headers });
    }

    // The former separate diorama URL is now only a compatibility alias: the
    // rotatable floating island is the sole hub at the root URL.
    if (site === "root" && /^\/diorama(?:\/|\/index\.html)?$/.test(pathname)) {
      url.pathname = "/";
      return Response.redirect(url.toString(), 308);
    }

    // Shared assets are global (not site-prefixed)
    if (pathname === "/shared" || pathname.startsWith("/shared/")) {
      const res = await tryPaths(env, url.origin, [
        pathname,
        pathname.endsWith("/") ? `${pathname}index.html` : null,
      ].filter(Boolean));
      if (res) return withSiteHeaders(res, pathname);
      return withSiteHeaders(new Response("Not found", { status: 404 }), pathname);
    }

    // Version belongs to the exact decoded asset tree, not just the HTML entry.
    // Never serve changed bytes under an older immutable URL.
    const versionedGameAsset = site === "gehirn"
      && pathname.startsWith("/games/tools/games-assets/")
      && ["GET", "HEAD"].includes(request.method) && url.searchParams.has("v");
    if (versionedGameAsset && url.searchParams.get("v") !== GAME_ASSET_VERSION) {
      return withSiteHeaders(new Response(request.method === "HEAD" ? null : "The game was updated. Reload the page.", { status: 409 }), pathname);
    }
    if (site === "gehirn") {
      const model = await fetchGameModel(request, env, pathname);
      if (model) return withSiteHeaders(model, pathname, "manual", versionedGameAsset);
    }

    // A directory index is only served under its trailing-slash URL, otherwise
    // relative links inside it (e.g. /fernwork → convert/) resolve one level too
    // high. The asset layer answers that with a redirect, which fetch() would
    // otherwise follow silently.
    if (!pathname.endsWith("/")) {
      const res = await env.ASSETS.fetch(new URL(`/${site}${pathname}`, url.origin), { redirect: "manual" });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location") === `/${site}${pathname}/`) {
        url.pathname = `${url.pathname}/`;
        return Response.redirect(url.toString(), 308);
      }
    }

    const found = await tryPaths(
      env,
      url.origin,
      candidatePaths(site, pathname)
    );
    if (found) return withSiteHeaders(found, pathname, "automatic", versionedGameAsset);

    const notFound = await tryPaths(env, url.origin, [
      `/${site}/404.html`,
    ]);
    if (notFound) {
      return withSiteHeaders(new Response(notFound.body, {
        status: 404,
        headers: notFound.headers,
      }), pathname);
    }

    return withSiteHeaders(new Response("Not found", { status: 404 }), pathname);
  },
};
