/**
 * Unlisted test mockups on gehirn.flofischer.org/<name>/ (files in sites/gehirn/<name>/).
 * Never linked from the site,
 * never in sitemap.xml or robots.txt; served with X-Robots-Tag noindex.
 * When adding one, also add it to MOCKUPS in sites/shared/pwa-worker.js (never cached by the PWA).
 * Agent skill: mockup-hosten.
 */
export const MOCKUPS = new Set([
  "projects", // former berg:work Projects web preview: now redirects to https://bergwork.app/demo/projects/ (worker/index.js)
  "fernlings", // Fernworld starter Fernlings as spinnable 3D models
  "fernwork", // Fernwork One redesign mockups
  "builder", // HimmelCAD Builder UI redesign (builder-ui-lab)
  "flaechenfenster", // HimmelCAD Builder: Create-surface window mockup (static, 2026-12-10)
  "win", // one-time Windows PC remote-access setup page (SSH + Tailscale)
  "games", // Fernworld Games test build: Fern Rangers, Pip's Tower, Fernling-Arena and Bounce Brigade
  "fernwork-editor-entwurf-2026-11", // Fernwork PDF editor design drafts, wave 2 (measure bar, properties, selection, stacks, phone drawer)
  "bergwork-web", // bergwork.app website overhaul concepts (Metadannye display font)
  "bergwork-pdf", // berg:work PDF in the Schliff look (three directions) and berg:work icon families
  "mueller", // Stefan Müller Vermessung website draft, password-protected (PASSWORD_SHA256 in worker/index.js)
  "hochzeit", // private venue viewer, same login as progress
  "progress", // project status board: timeline, kanban, open questions, agents (brett.json), password-protected
  "himmelcad-web", // himmelcad.com redesign draft (website/ in HimmelCAD, branch website-redesign), 2026-12-13
  "himmelcad-web-fable", // himmelcad.com redesign draft, second version (branch website-redesign-fable), 2026-12-13
]);

export function mockupName(pathname) {
  const first = pathname.split("/")[1] || "";
  return MOCKUPS.has(first) ? first : null;
}
