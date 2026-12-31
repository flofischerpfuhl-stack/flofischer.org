const API_URL = "../api/plan";

const STATUS_META = {
  offen: { label: "Offen", cls: "st-offen", dot: "dot-open" },
  angefragt: { label: "Angefragt", cls: "st-angefragt", dot: "dot-wait" },
  geplant: { label: "Geplant", cls: "st-geplant", dot: "dot-span" },
  geklaert: { label: "Geklärt", cls: "st-geklaert", dot: "dot-done" },
};

const TIMING_META = {
  fester_termin: { label: "Fester Termin", cls: "b-fix", dot: "dot-fix" },
  zeitspanne: { label: "Zeitspanne", cls: "b-span", dot: "dot-span" },
  jederzeit: { label: "Jederzeit", cls: "b-any", dot: "dot-any" },
};

const MONTHS = [
  { key: "2027-01", year: 2027, month: 0, label: "Januar 2027" },
  { key: "2027-02", year: 2027, month: 1, label: "Februar 2027" },
  { key: "2027-03", year: 2027, month: 2, label: "März 2027" },
  { key: "2027-04", year: 2027, month: 3, label: "April 2027" },
  { key: "2027-05", year: 2027, month: 4, label: "Mai 2027" },
];

const state = {
  data: null,
  view: "kanban",
  kanbanGroup: "timing", // "timing" | "status"
  search: "",
  person: "",
  category: "",
  owner: "",
  hideDone: false,
  editingId: null,
  draftChecklist: [],
  saving: false,
};

const $ = (sel) => document.querySelector(sel);
const app = $("#app");
const saveBadge = $("#save-state");
const dialog = $("#task-dialog");

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function personById(id) {
  return state.data?.people?.find((p) => p.id === id) || { id, name: id, role: "", contact: "" };
}

function formatDateDE(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}.${m}.${y}` : iso;
}

function linkifyContact(text) {
  let html = esc(text || "");
  html = html.replace(/(\+49[\d\s-]+|0\d{3,4}[\s/-]?\d{3,8})/g, (m) => {
    const clean = m.replace(/[^\d+]/g, "");
    return `<a href="tel:${clean}">${m}</a>`;
  });
  html = html.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,})/g, '<a href="mailto:$1">$1</a>');
  return html;
}

function updateCountdownAndProgress() {
  if (!state.data) return;
  const wedding = new Date("2027-05-01T14:00:00+02:00");
  const now = new Date();
  const days = Math.max(0, Math.ceil((wedding - now) / 86400000));
  $("#countdown").textContent = days > 0 ? `Noch ${days} Tage bis 01.05.2027` : "Hochzeitstag!";

  const tasks = state.data.tasks || [];
  const doneTasks = tasks.filter((t) => t.status === "geklaert").length;
  let totalChecks = 0;
  let doneChecks = 0;
  for (const t of tasks) {
    for (const c of t.checklist || []) {
      totalChecks++;
      if (c.done) doneChecks++;
    }
  }
  const pct = totalChecks ? Math.round((doneChecks / totalChecks) * 100) : 0;
  $("#progress-text").textContent = `${doneTasks}/${tasks.length} Karten geklärt · ${doneChecks}/${totalChecks} Punkte (${pct} %)`;
}

function populateFilters() {
  const personSel = $("#person-filter");
  const catSel = $("#category-filter");
  const curPerson = state.person;
  const curCat = state.category;

  const people = [...(state.data.people || [])].sort((a, b) => a.name.localeCompare(b.name, "de"));
  personSel.innerHTML = `<option value="">Alle Personen (${people.length})</option>` +
    people.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("");
  personSel.value = curPerson;

  const cats = [...new Set((state.data.tasks || []).map((t) => t.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"));
  catSel.innerHTML = `<option value="">Alle Bereiche</option>` +
    cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  catSel.value = curCat;
}

function filteredTasks() {
  const q = state.search.trim().toLowerCase();
  return (state.data?.tasks || []).filter((t) => {
    if (state.hideDone && t.status === "geklaert") return false;
    if (state.person && !(t.contacts || []).includes(state.person)) return false;
    if (state.category && t.category !== state.category) return false;
    if (state.owner && t.owner !== state.owner) return false;
    if (q) {
      const contactNames = (t.contacts || []).map((id) => personById(id).name).join(" ");
      const checkText = (t.checklist || []).map((c) => c.text).join(" ");
      const hay = `${t.title} ${t.description} ${t.category} ${t.window} ${contactNames} ${checkText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function updateFilterReset() {
  const active = Boolean(state.search || state.person || state.category || state.owner || state.hideDone);
  $("#reset-filters").hidden = !active;
}

async function persistPlan() {
  state.saving = true;
  saveBadge.className = "save-badge";
  saveBadge.textContent = "Speichert …";
  try {
    const res = await fetch(API_URL, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state.data),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const out = await res.json();
    if (out.updatedAt && state.data.meta) state.data.meta.updatedAt = out.updatedAt;
    saveBadge.textContent = "Gespeichert ✓";
  } catch (err) {
    saveBadge.className = "save-badge err";
    saveBadge.textContent = "Speichern fehlgeschlagen";
    console.error(err);
  } finally {
    state.saving = false;
  }
}

function renderTaskCard(task, draggable = false) {
  const tm = TIMING_META[task.timingType] || TIMING_META.jederzeit;
  const sm = STATUS_META[task.status] || STATUS_META.offen;
  const checks = task.checklist || [];
  const doneCount = checks.filter((c) => c.done).length;
  const pct = checks.length ? Math.round((doneCount / checks.length) * 100) : 0;
  const chips = (task.contacts || [])
    .map((id) => {
      const p = personById(id);
      return `<button type="button" class="person-chip" data-filter-person="${esc(id)}" title="Nach ${esc(p.name)} filtern">👤 ${esc(p.name)}</button>`;
    })
    .join("");

  const timingLabel = task.dueDate && task.timingType === "fester_termin"
    ? `📅 ${formatDateDE(task.dueDate)}`
    : task.window || tm.label;

  return `
    <article class="task-card ${task.status === "geklaert" ? "is-done" : ""}" data-task-id="${esc(task.id)}" ${draggable ? 'draggable="true"' : ""}>
      <div class="card-top">
        <span class="badge ${tm.cls}">${esc(timingLabel)}</span>
        <span class="badge ${sm.cls}">${esc(sm.label)}</span>
      </div>
      <h3 class="card-title">${esc(task.title)}</h3>
      <div class="card-meta">
        <span class="badge b-cat">${esc(task.category || "Allgemein")}</span>
        <span>· ${esc(task.owner || "Anna & Flo")}</span>
      </div>
      ${checks.length ? `
        <div class="mini-progress">
          <div class="mini-bar"><span style="width:${pct}%"></span></div>
          <span>${doneCount}/${checks.length}</span>
        </div>
      ` : ""}
      ${chips ? `<div class="chip-row">${chips}</div>` : ""}
      <div class="quick-status" role="group" aria-label="Status schnell wechseln">
        ${Object.entries(STATUS_META).map(([k, v]) => `
          <button type="button" class="${task.status === k ? "active" : ""}" data-quick-status="${k}" data-task-id="${esc(task.id)}">${esc(v.label)}</button>
        `).join("")}
      </div>
    </article>
  `;
}

function renderKanban() {
  const tasks = filteredTasks();
  const cols = state.kanbanGroup === "timing"
    ? [
        { key: "fester_termin", title: "Fester Termin", dot: "dot-fix", match: (t) => t.status !== "geklaert" && t.timingType === "fester_termin" },
        { key: "zeitspanne", title: "Zeitspanne / Vorlauf", dot: "dot-span", match: (t) => t.status !== "geklaert" && t.timingType === "zeitspanne" },
        { key: "jederzeit", title: "Jederzeit machbar", dot: "dot-any", match: (t) => t.status !== "geklaert" && t.timingType === "jederzeit" },
        { key: "geklaert", title: "Geklärt / Erledigt", dot: "dot-done", match: (t) => t.status === "geklaert" },
      ]
    : [
        { key: "offen", title: "Offen", dot: "dot-open", match: (t) => t.status === "offen" },
        { key: "angefragt", title: "Angefragt / Wartet", dot: "dot-wait", match: (t) => t.status === "angefragt" },
        { key: "geplant", title: "Geplant", dot: "dot-span", match: (t) => t.status === "geplant" },
        { key: "geklaert", title: "Geklärt", dot: "dot-done", match: (t) => t.status === "geklaert" },
      ];

  const html = `
    <div class="kanban-grid">
      ${cols.map((col) => {
        const list = tasks
          .filter(col.match)
          .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
        return `
          <section class="kanban-col" data-col-key="${col.key}" data-col-mode="${state.kanbanGroup}">
            <div class="col-head">
              <h2><span class="col-dot ${col.dot}"></span>${esc(col.title)}</h2>
              <span class="col-count">${list.length}</span>
            </div>
            ${list.length ? list.map((t) => renderTaskCard(t, true)).join("") : '<div class="empty-card" style="padding:14px;font-size:13px">Keine Karten</div>'}
          </section>
        `;
      }).join("")}
    </div>
  `;
  app.innerHTML = html;
  wireDragAndDrop();
}

function renderMonthGrid(year, month, tasksInMonth) {
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const fixDays = new Set();
  const spanDays = new Set();
  for (const t of tasksInMonth) {
    if (!t.dueDate) continue;
    const [y, m, d] = t.dueDate.split("-").map(Number);
    if (y === year && m === month + 1) {
      if (t.timingType === "fester_termin") fixDays.add(d);
      else spanDays.add(d);
    }
  }

  let cells = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]
    .map((wd) => `<div class="cal-wd">${wd}</div>`)
    .join("");
  for (let i = 0; i < startOffset; i++) cells += `<div></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const isWedding = year === 2027 && month === 4 && d === 1;
    const cls = isWedding ? "wedding-day" : fixDays.has(d) ? "has-fix" : spanDays.has(d) ? "has-span" : "";
    cells += `<div class="cal-day ${cls}">${d}</div>`;
  }
  return `<div class="cal-grid">${cells}</div>`;
}

function renderCalendar() {
  const tasks = filteredTasks();
  const anytime = tasks.filter((t) => t.timingType === "jederzeit" && t.status !== "geklaert");

  const monthsHtml = MONTHS.map((m) => {
    const list = tasks
      .filter((t) => {
        if (t.timingType === "jederzeit") return false;
        const targetMonth = t.timingType === "fester_termin" && t.dueDate
          ? t.dueDate.slice(0, 7)
          : (t.month || (t.dueDate ? t.dueDate.slice(0, 7) : null));
        return targetMonth === m.key;
      })
      .sort((a, b) => {
        if (a.timingType !== b.timingType) return a.timingType === "fester_termin" ? -1 : 1;
        return (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
      });

    return `
      <section class="month-card">
        <h2><span>${esc(m.label)}</span><span class="col-count">${list.length}</span></h2>
        ${renderMonthGrid(m.year, m.month, list)}
        <div class="month-tasks">
          ${list.length ? list.map((t) => renderTaskCard(t, false)).join("") : '<div class="empty-card" style="padding:10px;font-size:12.5px">Keine Einträge im Filter</div>'}
        </div>
      </section>
    `;
  }).join("");

  app.innerHTML = `
    <div class="cal-layout">
      <div class="months-grid">${monthsHtml}</div>
      <aside class="anytime-rail">
        <h2>Jederzeit machbar <span class="col-count">${anytime.length}</span></h2>
        <p style="margin:0;font-size:12.5px;color:var(--ink-soft)">Aufgaben ohne festen Termin – könnt ihr jederzeit vorziehen.</p>
        ${anytime.length ? anytime.map((t) => renderTaskCard(t, false)).join("") : '<div class="empty-card" style="padding:14px;font-size:13px">Alles erledigt!</div>'}
      </aside>
    </div>
  `;
}

function renderPeople() {
  const tasks = filteredTasks();
  const peopleList = (state.data.people || [])
    .map((p) => {
      const attached = tasks.filter((t) => (t.contacts || []).includes(p.id));
      const openTasks = attached.filter((t) => t.status !== "geklaert");
      const openChecks = openTasks.reduce((sum, t) => sum + (t.checklist || []).filter((c) => !c.done).length, 0);
      return { ...p, attached, openTasks, openChecks };
    })
    .filter((p) => p.attached.length > 0)
    .sort((a, b) => (b.openChecks - a.openChecks) || (b.openTasks.length - a.openTasks.length) || a.name.localeCompare(b.name, "de"));

  if (!peopleList.length) {
    app.innerHTML = `<div class="empty-card">Keine Personen mit passenden Aufgaben gefunden.</div>`;
    return;
  }

  app.innerHTML = `
    <div class="people-grid">
      ${peopleList.map((p) => `
        <section class="person-card">
          <div class="person-head">
            <div>
              <h3>${esc(p.name)}</h3>
              <div class="person-role">${esc(p.role)}</div>
              ${p.contact ? `<div class="person-contact">${linkifyContact(p.contact)}</div>` : ""}
            </div>
            <span class="badge ${p.openTasks.length ? "b-fix" : "b-any"}">${p.openTasks.length} offen</span>
          </div>
          ${p.attached.map((t) => {
            const sm = STATUS_META[t.status] || STATUS_META.offen;
            return `
              <div class="person-task-box">
                <div class="person-task-head" data-task-id="${esc(t.id)}">
                  <strong>${esc(t.title)}</strong>
                  <span class="badge ${sm.cls}">${esc(sm.label)}</span>
                </div>
                ${(t.checklist || []).map((c, idx) => `
                  <label class="inline-check ${c.done ? "done" : ""}">
                    <input type="checkbox" ${c.done ? "checked" : ""} data-inline-task="${esc(t.id)}" data-inline-idx="${idx}">
                    <span>${esc(c.text)}</span>
                  </label>
                `).join("")}
              </div>
            `;
          }).join("")}
        </section>
      `).join("")}
    </div>
  `;
}

function renderOverview() {
  const schedule = state.data.schedule || [];
  const budget = state.data.budget || [];
  const total = budget.reduce((s, b) => s + Number(b.plan || 0), 0);
  const fixed = budget.filter((b) => b.status === "geklaert").reduce((s, b) => s + Number(b.plan || 0), 0);
  const openEst = total - fixed;

  const fmtEUR = (n) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

  app.innerHTML = `
    <div class="overview-grid">
      <section class="panel">
        <h2>Ablauf Hochzeitswochenende</h2>
        <div class="timeline-list">
          ${schedule.map((s) => `
            <div class="tl-item">
              <div class="tl-time"><span class="tl-day">${esc(s.day)}</span>${esc(s.time)}</div>
              <div>
                <strong>${esc(s.title)}</strong>
                <div class="tl-where">${esc(s.where)}</div>
              </div>
            </div>
          `).join("")}
        </div>
      </section>

      <section class="panel">
        <h2>Budget-Übersicht (Schätzung)</h2>
        <div class="budget-summary">
          <div class="stat-box"><small>Gesamt geschätzt</small><strong>${fmtEUR(total)}</strong></div>
          <div class="stat-box"><small>Bereits geklärt / bestellt</small><strong>${fmtEUR(fixed)}</strong></div>
          <div class="stat-box"><small>Geplant / offen</small><strong>${fmtEUR(openEst)}</strong></div>
        </div>
        <table class="budget-table">
          <thead>
            <tr><th>Posten</th><th>Status</th><th class="num">Plan</th></tr>
          </thead>
          <tbody>
            ${budget.map((b) => {
              const sm = STATUS_META[b.status] || STATUS_META.offen;
              return `
                <tr>
                  <td><strong>${esc(b.item)}</strong><span class="budget-note">${esc(b.note || "")}</span></td>
                  <td><span class="badge ${sm.cls}">${esc(sm.label)}</span></td>
                  <td class="num"><strong>${fmtEUR(b.plan || 0)}</strong></td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </section>
    </div>
  `;
}

function render() {
  if (!state.data) return;
  updateCountdownAndProgress();
  updateFilterReset();
  $("#kanban-mode").hidden = state.view !== "kanban";
  $("#filterbar").hidden = state.view === "overview";

  if (state.view === "kanban") renderKanban();
  else if (state.view === "calendar") renderCalendar();
  else if (state.view === "people") renderPeople();
  else renderOverview();
}

function wireDragAndDrop() {
  let draggedId = null;
  app.querySelectorAll(".task-card[draggable=true]").forEach((card) => {
    card.addEventListener("dragstart", (e) => {
      draggedId = card.dataset.taskId;
      e.dataTransfer.effectAllowed = "move";
    });
  });
  app.querySelectorAll(".kanban-col").forEach((col) => {
    col.addEventListener("dragover", (e) => {
      e.preventDefault();
      col.classList.add("drag-over");
    });
    col.addEventListener("dragleave", () => col.classList.remove("drag-over"));
    col.addEventListener("drop", async (e) => {
      e.preventDefault();
      col.classList.remove("drag-over");
      if (!draggedId) return;
      const task = state.data.tasks.find((t) => t.id === draggedId);
      if (!task) return;
      const key = col.dataset.colKey;
      if (col.dataset.colMode === "status") {
        task.status = key;
      } else {
        if (key === "geklaert") {
          task.status = "geklaert";
        } else {
          task.timingType = key;
          if (task.status === "geklaert") task.status = "offen";
        }
      }
      render();
      await persistPlan();
    });
  });
}

function renderDialogChecklist() {
  const box = $("#f-checklist");
  box.innerHTML = state.draftChecklist.map((c, idx) => `
    <div class="check-edit-row">
      <input type="checkbox" ${c.done ? "checked" : ""} data-draft-check="${idx}">
      <input type="text" value="${esc(c.text)}" data-draft-text="${idx}">
      <button type="button" data-draft-del="${idx}" title="Entfernen">✕</button>
    </div>
  `).join("");
}

function openTaskDialog(taskId = null) {
  const task = taskId ? state.data.tasks.find((t) => t.id === taskId) : null;
  state.editingId = task ? task.id : null;
  $("#modal-title").textContent = task ? `Aufgabe bearbeiten (${task.id})` : "Neue Aufgabe";
  $("#delete-task-btn").hidden = !task;

  $("#f-title").value = task?.title || "";
  $("#f-status").value = task?.status || "offen";
  $("#f-timing").value = task?.timingType || "zeitspanne";
  $("#f-due").value = task?.dueDate || "";
  $("#f-window").value = task?.window || "";
  $("#f-category").value = task?.category || "Location & Aufbau";
  $("#f-owner").value = task?.owner || "Anna & Flo";
  $("#f-desc").value = task?.description || "";

  const selectedContacts = new Set(task?.contacts || []);
  const people = [...(state.data.people || [])].sort((a, b) => a.name.localeCompare(b.name, "de"));
  $("#f-contacts").innerHTML = people.map((p) => `
    <label>
      <input type="checkbox" value="${esc(p.id)}" ${selectedContacts.has(p.id) ? "checked" : ""}>
      <span>${esc(p.name)}</span>
    </label>
  `).join("");

  state.draftChecklist = (task?.checklist || []).map((c) => ({ ...c }));
  renderDialogChecklist();
  $("#new-check-text").value = "";
  dialog.showModal();
}

// Event delegation on main app
app.addEventListener("click", async (e) => {
  const personBtn = e.target.closest("[data-filter-person]");
  if (personBtn) {
    e.stopPropagation();
    const pid = personBtn.dataset.filterPerson;
    state.person = state.person === pid ? "" : pid;
    $("#person-filter").value = state.person;
    render();
    return;
  }

  const quickBtn = e.target.closest("[data-quick-status]");
  if (quickBtn) {
    e.stopPropagation();
    const task = state.data.tasks.find((t) => t.id === quickBtn.dataset.taskId);
    if (task) {
      task.status = quickBtn.dataset.quickStatus;
      render();
      await persistPlan();
    }
    return;
  }

  if (e.target.closest("input[data-inline-task]")) return;

  const card = e.target.closest("[data-task-id]");
  if (card) {
    openTaskDialog(card.dataset.taskId);
  }
});

app.addEventListener("change", async (e) => {
  const cb = e.target.closest("input[data-inline-task]");
  if (!cb) return;
  const task = state.data.tasks.find((t) => t.id === cb.dataset.inlineTask);
  const idx = Number(cb.dataset.inlineIdx);
  if (task && task.checklist?.[idx]) {
    task.checklist[idx].done = cb.checked;
    if (task.checklist.every((c) => c.done) && task.status !== "geklaert") {
      task.status = "geklaert";
    }
    render();
    await persistPlan();
  }
});

// Toolbar & filter listeners
document.querySelectorAll(".view-tabs button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".view-tabs button").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
    state.view = btn.dataset.view;
    render();
  });
});

document.querySelectorAll("#kanban-mode button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#kanban-mode button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    state.kanbanGroup = btn.dataset.group;
    render();
  });
});

$("#search-input").addEventListener("input", (e) => { state.search = e.target.value; render(); });
$("#person-filter").addEventListener("change", (e) => { state.person = e.target.value; render(); });
$("#category-filter").addEventListener("change", (e) => { state.category = e.target.value; render(); });
$("#owner-filter").addEventListener("change", (e) => { state.owner = e.target.value; render(); });
$("#hide-done").addEventListener("change", (e) => { state.hideDone = e.target.checked; render(); });
$("#reset-filters").addEventListener("click", () => {
  state.search = "";
  state.person = "";
  state.category = "";
  state.owner = "";
  state.hideDone = false;
  $("#search-input").value = "";
  $("#person-filter").value = "";
  $("#category-filter").value = "";
  $("#owner-filter").value = "";
  $("#hide-done").checked = false;
  render();
});

$("#add-task-btn").addEventListener("click", () => openTaskDialog(null));
$("#close-dialog").addEventListener("click", () => dialog.close());
$("#cancel-dialog").addEventListener("click", () => dialog.close());

$("#f-checklist").addEventListener("change", (e) => {
  const i = e.target.dataset.draftCheck;
  if (i !== undefined) state.draftChecklist[Number(i)].done = e.target.checked;
});
$("#f-checklist").addEventListener("input", (e) => {
  const i = e.target.dataset.draftText;
  if (i !== undefined) state.draftChecklist[Number(i)].text = e.target.value;
});
$("#f-checklist").addEventListener("click", (e) => {
  const i = e.target.dataset.draftDel;
  if (i !== undefined) {
    state.draftChecklist.splice(Number(i), 1);
    renderDialogChecklist();
  }
});

$("#add-check-btn").addEventListener("click", () => {
  const input = $("#new-check-text");
  const txt = input.value.trim();
  if (!txt) return;
  state.draftChecklist.push({ text: txt, done: false });
  input.value = "";
  renderDialogChecklist();
});

$("#delete-task-btn").addEventListener("click", async () => {
  if (!state.editingId) return;
  state.data.tasks = state.data.tasks.filter((t) => t.id !== state.editingId);
  dialog.close();
  populateFilters();
  render();
  await persistPlan();
});

$("#task-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = $("#f-title").value.trim();
  if (!title) return;

  const dueDate = $("#f-due").value || null;
  const timingType = $("#f-timing").value;
  const month = dueDate ? dueDate.slice(0, 7) : null;
  const contacts = [...$("#f-contacts").querySelectorAll("input:checked")].map((cb) => cb.value);
  const checklist = state.draftChecklist.filter((c) => c.text.trim()).map((c) => ({ text: c.text.trim(), done: Boolean(c.done) }));

  const payload = {
    title,
    status: $("#f-status").value,
    timingType,
    dueDate,
    month,
    window: $("#f-window").value.trim() || (dueDate ? formatDateDE(dueDate) : TIMING_META[timingType].label),
    category: $("#f-category").value,
    owner: $("#f-owner").value,
    description: $("#f-desc").value.trim(),
    contacts,
    checklist,
  };

  if (state.editingId) {
    const idx = state.data.tasks.findIndex((t) => t.id === state.editingId);
    if (idx !== -1) state.data.tasks[idx] = { ...state.data.tasks[idx], ...payload };
  } else {
    const nextNum = state.data.tasks.reduce((max, t) => Math.max(max, Number(String(t.id).replace(/\D/g, "")) || 0), 0) + 1;
    state.data.tasks.push({ id: `T${String(nextNum).padStart(2, "0")}`, ...payload });
  }

  dialog.close();
  populateFilters();
  render();
  await persistPlan();
});

async function init() {
  try {
    const res = await fetch(API_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.data = await res.json();
    populateFilters();
    render();
  } catch (err) {
    app.innerHTML = `<div class="empty-card">Plan konnte nicht geladen werden (${esc(err.message)}). Bitte Seite neu laden.</div>`;
  }
}

init();
