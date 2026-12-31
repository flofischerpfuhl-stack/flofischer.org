const $ = id => document.getElementById(id);
const labels = ["Gesamtgelände", "Vorplatz", "Südplatz", "Foyer", "Festsaal", "Draufsicht"];
const progress = $("load").querySelector("progress");
const status = $("load").querySelector("span");
const buttons = labels.map((name, i) => {
  const button = document.createElement("button");
  const img = new Image();
  img.alt = "";
  img.fetchPriority = i ? "auto" : "high";
  button.append(img, name);
  button.onclick = () => select(i);
  $("views").append(button);
  return button;
});
let index = 0, viewer, keepGallery = false, hintTimer;
const is3D = () => !$("scene").hidden;
const pressed = (element, value) => element.setAttribute("aria-pressed", String(value));

function showPicture() {
  const url = buttons[index].firstChild.src;
  if (!url) return;
  $("gallery").style.setProperty("--back", `url("${url}")`);
  $("picture").src = url;
  $("picture").alt = labels[index];
}

function select(i) {
  index = (i + labels.length) % labels.length;
  buttons.forEach((b, n) => pressed(b, n === index));
  if (is3D()) {
    if (viewer.walking && (index === 0 || index === 5)) walk(false);
    viewer.jump(index);
    if (viewer.walking) fold(true);
    syncRoof();
  } else {
    keepGallery = true;
    showPicture();
  }
}

function hint(message) {
  clearTimeout(hintTimer);
  $("hint").hidden = false;
  $("hint").textContent = message;
  hintTimer = setTimeout(() => { $("hint").hidden = true; }, 4100);
}

function fold(closed) {
  $("views").hidden = closed;
  $("stick").hidden = !closed || !viewer?.walking;
  $("fold").setAttribute("aria-expanded", String(!closed));
  $("fold").setAttribute("aria-label", closed ? "Ansichten öffnen" : "Ansichten einklappen");
  $("fold").innerHTML = closed ? '<svg><use href="#grid"/></svg>Ansichten'
    : '<svg><use href="#arrow"/></svg>';
  viewer?.resize();
}

function syncRoof() {
  const shown = viewer.roof();
  $("roof").querySelector("span").textContent = shown ? "Dach an" : "Dach aus";
  pressed($("roof"), shown);
}

function walk(on) {
  if (on && (index === 0 || index === 5)) select(index === 0 ? 1 : 4);
  viewer.walk(on);
  pressed($("walk"), on);
  $("walk").querySelector("span").textContent = on ? "Beenden" : "Gehen";
  $("stick").hidden = !on;
  if (on) {
    fold(true);
    hint(matchMedia("(pointer:coarse)").matches ? "Links gehen · rechts umschauen" : "WASD zum Gehen · ziehen zum Umschauen · Esc beendet");
  } else $("hint").hidden = true;
}

function display(model) {
  if (viewer?.walking) walk(false);
  $("gallery").hidden = model;
  $("scene").hidden = $("walk").hidden = $("roof").hidden = !model;
  pressed($("photos"), !model);
  pressed($("three"), model);
  select(index);
  if (model) {
    viewer.resize();
    hint(matchMedia("(pointer:coarse)").matches ? "Ziehen zum Drehen · zwei Finger zum Zoomen und Verschieben" : "Ziehen zum Drehen · Mausrad zum Zoomen · rechts ziehen zum Verschieben");
  } else $("hint").hidden = true;
}

$("photos").onclick = () => display(false);
$("three").onclick = () => display(true);
$("roof").onclick = () => { viewer.roof(!viewer.roof()); syncRoof(); };
$("walk").onclick = () => walk(!viewer.walking);
$("fold").onclick = () => fold(!$("views").hidden);
$("retry").onclick = () => location.reload();
window.addEventListener("keydown", e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "Escape" && viewer?.walking) walk(false);
  if (!is3D() && e.key === "ArrowRight") select(index + 1);
  if (!is3D() && e.key === "ArrowLeft") select(index - 1);
  if (is3D() && !viewer.walking && /^Key[WASD]$/.test(e.code)) walk(true);
});
let start;
$("gallery").onpointerdown = e => { start = e.clientX; $("gallery").setPointerCapture(e.pointerId); };
$("gallery").onpointerup = e => {
  if (Math.abs(e.clientX - start) > 36) select(index + Math.sign(start - e.clientX));
  else fold(!$("views").hidden);
};
$("gallery").ondragstart = () => false;

async function load() {
  const manifest = await fetch("./data/manifest.json");
  if (!manifest.ok) throw Error();
  const {revision, bytes, previews} = await manifest.json();
  if (!/^[a-f0-9]{24}$/.test(revision) || !(bytes > 0)) throw Error();
  const dir = `./data/${revision}/`;
  // All six small images arrive in one authenticated response. Replace each
  // only once the full render has decoded, even if the user switches early.
  buttons.forEach((button, i) => {
    pressed(button, i === index);
    if (previews?.[i]) button.firstChild.src = "data:image/webp;base64," + previews[i];
    const full = new Image();
    full.alt = "";
    full.fetchPriority = i === index ? "high" : "auto";
    full.onload = () => {
      button.firstChild.replaceWith(full);
      if (i === index && !is3D()) showPicture();
    };
    full.src = dir + (i + 1) + ".webp";
  });
  showPicture();
  status.textContent = "3D-Modell laden …";
  const module = import("./model.js");
  const response = await fetch(dir + "model.glb");
  if (!response.ok) throw Error();
  const reader = response.body.getReader();
  const data = new Uint8Array(bytes);
  let offset = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    data.set(value, offset);
    offset += value.length;
    progress.value = Math.floor(offset / bytes * 90);
    status.textContent = `3D-Modell laden · ${progress.value} %`;
  }
  if (offset !== bytes) throw Error();
  status.textContent = "3D-Ansicht vorbereiten …";
  viewer = await (await module).createViewer($("scene"), $("stick"), data.buffer, () => {
    display(false);
    failed();
  });
  progress.value = 100;
  $("three").disabled = false;
  $("load").hidden = true;
  if (!keepGallery) display(true);
}

function failed() {
  $("load").hidden = $("retry").hidden = false;
  $("three").disabled = progress.hidden = true;
  status.textContent = viewer || $("picture").src ? "3D momentan nicht verfügbar" : "Ansichten nicht verfügbar";
}
load().catch(failed);
