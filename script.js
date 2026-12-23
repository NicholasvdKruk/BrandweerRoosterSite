const rosterGrid = document.querySelector("#rosterGrid");
const weekLabel = document.querySelector("#weekLabel");
const locationFilter = document.querySelector("#locationFilter");
const dialog = document.querySelector("#shiftDialog");
const form = document.querySelector("#shiftForm");
const deleteShiftButton = document.querySelector("#deleteShift");
const dialogTitle = document.querySelector("#dialogTitle");

let weekStart = startOfWeek(new Date());
let editingId = null;
let currentView = "roster";

const sampleShifts = [
  {
    id: "weekly-exercise",
    recurring: true,
    weekday: 3,
    location: "Post 1",
    title: "Woensdagoefening",
    description: "Gebruik de blusleiding en oefen de aansluiting op de tankautospuit.",
    start: "19:00",
    end: "23:00"
  }
];

let shifts = [];
let isPlanner = false;

const samplePersonnel = [
  { id: "1", name: "Mark de Boer", role: "Bevelvoerder" },
  { id: "2", name: "Laura van Dijk", role: "Bevelvoerder" },
  { id: "3", name: "Peter Bakker", role: "Bevelvoerder" },
  { id: "4", name: "Sanne Jansen", role: "Voertuigbediener" },
  { id: "5", name: "Tom Smit", role: "Voertuigbediener" },
  { id: "6", name: "Milan Visser", role: "Voertuigbediener" },
  { id: "7", name: "Eva Mulder", role: "Voertuigbediener" },
  { id: "8", name: "Daan de Wit", role: "Brandweerman-manschappen" },
  { id: "9", name: "Femke van Leeuwen", role: "Brandweerman-manschappen" },
  { id: "10", name: "Rick Vos", role: "Brandweerman-manschappen" },
  { id: "11", name: "Nina Bos", role: "Brandweerman-manschappen" },
  { id: "12", name: "Jesse Peters", role: "Brandweerman-manschappen" },
  { id: "13", name: "Lisanne Hendriks", role: "Brandweerman-manschappen" },
  { id: "14", name: "Kevin de Groot", role: "Brandweerman-manschappen" },
  { id: "15", name: "Kim Vermeer", role: "Brandweerman-manschappen" },
  { id: "16", name: "Jeroen Meijer", role: "Brandweerman-manschappen" },
  { id: "17", name: "Anne Kuipers", role: "Brandweerman-manschappen" },
  { id: "18", name: "Robin van Vliet", role: "Aspirant-brandweerman" },
  { id: "19", name: "Julia Kok", role: "Aspirant-brandweerman" },
  { id: "20", name: "Sem van der Meer", role: "Aspirant-brandweerman" }
];

let personnel = [];

const sampleExerciseTemplates = [
  { id: "template-1", title: "Woensdagoefening", description: "Gebruik de blusleiding en oefen de aansluiting op de tankautospuit.", location: "Post 1", start: "19:00", end: "23:00" },
  { id: "template-2", title: "Brand in woning", description: "Scenario met een woningbrand, verkenning en overwinningsaanval.", location: "Post 1", start: "19:00", end: "22:30" },
  { id: "template-3", title: "Verkeersongeval", description: "Oefenen van vrijwerken en stabiliseren na een verkeersongeval.", location: "Post 2", start: "19:00", end: "22:00" }
];

let exerciseTemplates = [];
let editingTemplateId = null;

function startOfWeek(date) {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = copy.getDate() - day + (day === 0 ? -6 : 1);
  copy.setDate(diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(date, amount) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + amount);
  return copy;
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatWeekLabel(start) {
  const end = addDays(start, 6);
  const sameMonth = start.getMonth() === end.getMonth();
  const month = new Intl.DateTimeFormat("nl-NL", { month: "short" }).format(start);
  if (sameMonth) return `${start.getDate()} - ${end.getDate()} ${month} ${end.getFullYear()}`;
  const endMonth = new Intl.DateTimeFormat("nl-NL", { month: "short" }).format(end);
  return `${start.getDate()} ${month} - ${end.getDate()} ${endMonth} ${end.getFullYear()}`;
}

function render() {
  const todayKey = toDateKey(new Date());
  const location = locationFilter.value;
  rosterGrid.innerHTML = "";
  weekLabel.textContent = formatWeekLabel(weekStart);

  for (let index = 0; index < 7; index++) {
    const date = addDays(weekStart, index);
    const dateKey = toDateKey(date);
    const dayName = new Intl.DateTimeFormat("nl-NL", { weekday: "short" }).format(date).replace(".", "");
    const visibleShifts = shifts.filter((shift) =>
      (
        (shift.recurring && date.getDay() === shift.weekday) ||
        (!shift.recurring && shift.date === dateKey)
      ) &&
      (location === "all" || shift.location === location)
    );

    const column = document.createElement("section");
    column.className = `day-column${dateKey === todayKey ? " today" : ""}`;
    column.setAttribute("role", "gridcell");
    column.innerHTML = `
      <header class="day-header">
        <div>
          <span class="day-name">${dayName}</span>
          <span class="day-number">${String(date.getDate()).padStart(2, "0")}</span>
        </div>
        <div class="day-header-actions">
          <span class="shift-count">${visibleShifts.length}</span>
          ${currentView === "roster-maker" ? `
            <button class="day-add-button" type="button" aria-label="Oefening toevoegen op ${dayName} ${date.getDate()}">
              <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          ` : ""}
        </div>
      </header>
      <div class="shift-list"></div>
    `;

    if (currentView === "roster-maker") {
      column.querySelector(".day-add-button").addEventListener("click", () => {
        openShiftDialog();
        form.elements.date.value = dateKey;
      });
    }

    const list = column.querySelector(".shift-list");
    visibleShifts.forEach((shift) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "shift-card";
      card.dataset.location = shift.location;
      card.innerHTML = `
        <span class="time">${escapeHtml(shift.start)} - ${escapeHtml(shift.end)}</span>
        <span class="person">${escapeHtml(shift.title)}</span>
        <span class="role">${escapeHtml(shift.location)}</span>
      `;
      card.addEventListener("click", () => {
        if (currentView === "roster-maker") {
          openShiftDialog({ ...shift, date: shift.date || dateKey });
          return;
        }
        const params = new URLSearchParams({
          id: shift.id,
          date: dateKey
        });
        window.location.href = `exercise.html?${params.toString()}`;
      });
      list.appendChild(card);
    });

    rosterGrid.appendChild(column);
  }
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = String(value);
  return element.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function initials(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function renderShiftTemplateOptions() {
  const select = document.querySelector("#shiftTemplate");
  select.innerHTML = exerciseTemplates.map((template) =>
    `<option value="${escapeHtml(template.id)}">${escapeHtml(template.title)}</option>`
  ).join("");
}

function applyTemplateToShiftForm() {
  const templateId = document.querySelector("#shiftTemplate").value;
  const template = exerciseTemplates.find((item) => item.id === templateId);
  if (!template) return;
  form.elements.location.value = template.location;
  form.elements.description.value = template.description;
  form.elements.start.value = template.start;
  form.elements.end.value = template.end;
}

function renderPersonnel() {
  const search = document.querySelector("#personnelSearch").value.trim().toLowerCase();
  const filtered = personnel.filter((person) =>
    `${person.name} ${person.role}`.toLowerCase().includes(search)
  );

  const counts = {
    "Bevelvoerder": personnel.filter((person) => person.role === "Bevelvoerder").length,
    "Voertuigbediener": personnel.filter((person) => person.role === "Voertuigbediener").length,
    "Brandweerman-manschappen": personnel.filter((person) => person.role === "Brandweerman-manschappen").length,
    "Aspirant-brandweerman": personnel.filter((person) => person.role === "Aspirant-brandweerman").length
  };

  document.querySelector("#personnelSummary").innerHTML = `
    <div class="summary-card"><span>Totaal</span><strong>${personnel.length}</strong></div>
    <div class="summary-card"><span>Bevelvoerders</span><strong>${counts.Bevelvoerder}</strong></div>
    <div class="summary-card"><span>Voertuigbedieners</span><strong>${counts.Voertuigbediener}</strong></div>
    <div class="summary-card"><span>Aspiranten</span><strong>${counts["Aspirant-brandweerman"]}</strong></div>
  `;

  document.querySelector("#personnelList").innerHTML = filtered.map((person) => `
    <article class="person-card">
      <div class="avatar">${escapeHtml(initials(person.name))}</div>
      <div class="person-info">
        <strong>${escapeHtml(person.name)}</strong>
        <span>${person.role === "Brandweerman-manschappen"
          ? "Brandweerman / manschap"
          : person.role === "Voertuigbediener"
            ? "Voertuigbediener / chauffeur"
            : escapeHtml(person.role)}</span>
        <span class="role-tag">${escapeHtml(person.role)}</span>
      </div>
    </article>
  `).join("");
}

function openShiftDialog(shift = null) {
  editingId = shift?.id ?? null;
  dialogTitle.textContent = shift ? "Oefening bewerken" : "Oefening toevoegen";
  deleteShiftButton.hidden = !shift;
  renderShiftTemplateOptions();

  if (shift) {
    form.elements.date.value = shift.date || toDateKey(addDays(weekStart, 2));
    form.elements.location.value = shift.location;
    form.elements.template.value = exerciseTemplates.find((item) =>
      item.title === shift.title
    )?.id || exerciseTemplates[0]?.id || "";
    form.elements.description.value = shift.description || "";
    form.elements.start.value = shift.start;
    form.elements.end.value = shift.end;
  } else {
    form.reset();
    renderShiftTemplateOptions();
    applyTemplateToShiftForm();
    form.elements.date.value = toDateKey(addDays(weekStart, 2));
  }

  dialog.showModal();
  form.elements.template.focus();
}

function closeDialog() {
  dialog.close();
  editingId = null;
}

document.querySelector("#addShiftButton").addEventListener("click", () => openShiftDialog());
document.querySelector("#shiftTemplate").addEventListener("change", applyTemplateToShiftForm);
document.querySelector("#closeDialog").addEventListener("click", closeDialog);
document.querySelector("#cancelDialog").addEventListener("click", closeDialog);
document.querySelector("#previousWeek").addEventListener("click", () => {
  weekStart = addDays(weekStart, -7);
  render();
  renderPersonnel();
  document.querySelector("#addShiftButton").hidden = true;
  renderExerciseLibrary();
  renderShiftTemplateOptions();
  document.querySelector("#addShiftButton").hidden = true;
  renderPersonnel();
});
document.querySelector("#nextWeek").addEventListener("click", () => {
  weekStart = addDays(weekStart, 7);
  render();
});
document.querySelector("#todayButton").addEventListener("click", () => {
  weekStart = startOfWeek(new Date());
  render();
});
locationFilter.addEventListener("change", render);

const mobileMenu = document.querySelector(".mobile-menu");
const sidebar = document.querySelector(".sidebar");
const sidebarOverlay = document.querySelector(".sidebar-overlay");

function setMenuOpen(open) {
  const restoreFocus = !open && window.innerWidth <= 980 &&
    (sidebar.contains(document.activeElement) || document.activeElement === sidebarOverlay);
  sidebar.classList.toggle("open", open);
  sidebarOverlay.hidden = !open;
  mobileMenu.setAttribute("aria-expanded", String(open));
  if (restoreFocus) mobileMenu.focus();
}

mobileMenu.addEventListener("click", () => setMenuOpen(!sidebar.classList.contains("open")));
document.querySelector(".sidebar-close").addEventListener("click", () => setMenuOpen(false));
sidebarOverlay.addEventListener("click", () => setMenuOpen(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && sidebar.classList.contains("open")) {
    setMenuOpen(false);
    mobileMenu.focus();
  }
});
window.addEventListener("resize", () => {
  if (window.innerWidth > 980 && sidebar.classList.contains("open")) setMenuOpen(false);
});

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    setMenuOpen(false);
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    currentView = button.dataset.view;
    const showPersonnel = button.dataset.view === "employees";
    const showExercises = button.dataset.view === "exercises";
    const showRoster = button.dataset.view === "roster";
    const showRosterMaker = button.dataset.view === "roster-maker";
    const showRequests = button.dataset.view === "requests";
    const hideRosterViews = !showRoster && !showRosterMaker;
    document.querySelector(".toolbar").hidden = hideRosterViews;
    document.querySelector(".roster-card").hidden = hideRosterViews;
    document.querySelector("#personnelView").hidden = !showPersonnel;
    document.querySelector("#exerciseLibrary").hidden = !showExercises;
    document.querySelector("#requestsView").hidden = !showRequests;

    const eyebrow = document.querySelector(".topbar .eyebrow");
    const heading = document.querySelector(".topbar h1");
    const addButton = document.querySelector("#addShiftButton");
    if (showPersonnel) {
      eyebrow.textContent = "Personeelsregister";
      heading.textContent = "Brandweermensen";
      addButton.hidden = true;
      renderPersonnel();
    } else if (showExercises) {
      eyebrow.textContent = "Oefeningenbibliotheek";
      heading.textContent = "Oefeningen";
      addButton.hidden = true;
      renderExerciseLibrary();
    } else if (showRosterMaker) {
      eyebrow.textContent = "Roosterbeheer";
      heading.textContent = "Rooster maken";
      addButton.hidden = true;
      render();
    } else if (showRoster) {
      eyebrow.textContent = "Oefeningenplanning";
      heading.textContent = "Wekelijks rooster";
      addButton.hidden = true;
      render();
    } else if (showRequests) {
      eyebrow.textContent = "Accountbeheer";
      heading.textContent = "Accountaanvragen";
      addButton.hidden = true;
      loadRequests();
    } else {
      eyebrow.textContent = "Instellingen";
      heading.textContent = "Instellingen";
      addButton.hidden = true;
    }
  });
});

document.querySelector("#personnelSearch").addEventListener("input", renderPersonnel);

async function loadRequests() {
  const status = document.querySelector("#requestsStatus");
  const list = document.querySelector("#requestsList");
  const refresh = document.querySelector("#refreshRequests");
  status.textContent = "Aanvragen laden...";
  list.replaceChildren();
  refresh.disabled = true;
  try {
    const result = await db.rpc("brandweer_pending_users");
    if (result.error) throw result.error;
    status.textContent = result.data.length ? "" : "Er zijn geen openstaande aanvragen.";
    result.data.forEach((request) => {
      const card = document.createElement("article");
      card.className = "request-card";
      const info = document.createElement("div");
      const email = document.createElement("strong");
      email.textContent = request.email;
      const details = document.createElement("p");
      details.textContent = request.email_confirmed ? "E-mailadres bevestigd" : "Wacht op e-mailbevestiging";
      const approve = document.createElement("button");
      approve.className = "primary-button";
      approve.type = "button";
      approve.textContent = "Goedkeuren";
      approve.disabled = !request.email_confirmed;
      approve.addEventListener("click", async () => {
        if (!confirm(`Geef je ${request.email} toegang als lid?`)) return;
        approve.disabled = true;
        try {
          const approval = await db.rpc("brandweer_approve_user", { request_id: request.id });
          if (approval.error) throw approval.error;
          if (await loadRequests()) {
            status.textContent = `${request.email} is goedgekeurd en kan nu inloggen.`;
          }
        } catch (error) {
          showError(error);
          approve.disabled = false;
        }
      });
      info.append(email, details);
      card.append(info, approve);
      list.append(card);
    });
    return true;
  } catch (error) {
    console.error(error);
    status.textContent = `Aanvragen konden niet worden geladen: ${error.message}`;
    return false;
  } finally {
    refresh.disabled = false;
  }
}

document.querySelector("#refreshRequests").addEventListener("click", loadRequests);

function renderExerciseLibrary() {
  const search = document.querySelector("#exerciseSearch").value.trim().toLowerCase();
  const filtered = exerciseTemplates.filter((template) =>
    `${template.title} ${template.description} ${template.location}`.toLowerCase().includes(search)
  );

  document.querySelector("#exerciseList").innerHTML = filtered.map((template) => `
    <article class="exercise-card">
      <div class="exercise-card-head">
        <h3>${escapeHtml(template.title)}</h3>
        ${isPlanner ? `<button class="edit-exercise" type="button" data-template-id="${escapeHtml(template.id)}" aria-label="Bewerk ${escapeHtml(template.title)}">
          <svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </button>` : ""}
      </div>
      <p class="exercise-card-meta">${escapeHtml(template.start)} - ${escapeHtml(template.end)}</p>
      <div class="exercise-card-location">${escapeHtml(template.location)}</div>
      <p class="exercise-card-description">${escapeHtml(template.description)}</p>
    </article>
  `).join("");

  document.querySelectorAll("[data-template-id]").forEach((button) => {
    button.addEventListener("click", () => openExerciseDialog(
      exerciseTemplates.find((template) => template.id === button.dataset.templateId)
    ));
  });
}

const exerciseDialog = document.querySelector("#exerciseDialog");
const exerciseForm = document.querySelector("#exerciseForm");

function openExerciseDialog(template = null) {
  editingTemplateId = template?.id || null;
  document.querySelector("#exerciseDialogTitle").textContent = template ? "Oefening bewerken" : "Oefening aanmaken";
  document.querySelector("#deleteExercise").hidden = !template;
  if (template) {
    exerciseForm.elements.title.value = template.title;
    exerciseForm.elements.description.value = template.description;
    exerciseForm.elements.location.value = template.location;
    exerciseForm.elements.start.value = template.start;
    exerciseForm.elements.end.value = template.end;
  } else {
    exerciseForm.reset();
  }
  exerciseDialog.showModal();
  exerciseForm.elements.title.focus();
}

document.querySelector("#addExerciseButton").addEventListener("click", () => openExerciseDialog());
document.querySelector("#closeExerciseDialog").addEventListener("click", () => exerciseDialog.close());
document.querySelector("#cancelExerciseDialog").addEventListener("click", () => exerciseDialog.close());
document.querySelector("#exerciseSearch").addEventListener("input", renderExerciseLibrary);

exerciseForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(exerciseForm);
  const template = {
    id: editingTemplateId || crypto.randomUUID(),
    title: data.get("title").trim(),
    description: data.get("description").trim(),
    location: data.get("location"),
    start: data.get("start"),
    end: data.get("end")
  };
  try {
    const result = await db.from("brandweer_templates").upsert(template).select().single();
    if (result.error) throw result.error;
    exerciseTemplates = [...exerciseTemplates.filter((item) => item.id !== template.id), result.data];
    exerciseDialog.close();
    renderExerciseLibrary();
    renderShiftTemplateOptions();
  } catch (error) { showError(error); }
});

document.querySelector("#deleteExercise").addEventListener("click", async () => {
  if (!editingTemplateId) return;
  try {
    const result = await db.from("brandweer_templates").delete().eq("id", editingTemplateId).select();
    if (result.error) throw result.error;
    if (!result.data.length) throw new Error("De oefening kon niet worden verwijderd.");
    exerciseTemplates = exerciseTemplates.filter((template) => template.id !== editingTemplateId);
    exerciseDialog.close();
    renderExerciseLibrary();
    renderShiftTemplateOptions();
  } catch (error) { showError(error); }
});

const personnelDialog = document.querySelector("#personnelDialog");
const personnelForm = document.querySelector("#personnelForm");

document.querySelector("#addPersonnelButton").addEventListener("click", () => {
  personnelForm.reset();
  personnelDialog.showModal();
  personnelForm.elements.name.focus();
});
document.querySelector("#closePersonnelDialog").addEventListener("click", () => personnelDialog.close());
document.querySelector("#cancelPersonnelDialog").addEventListener("click", () => personnelDialog.close());

personnelForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(personnelForm);
  const person = {
    id: crypto.randomUUID(),
    name: data.get("name").trim(),
    role: data.get("role")
  };
  try {
    const result = await db.from("brandweer_personnel").insert(person).select().single();
    if (result.error) throw result.error;
    personnel.push(result.data);
    personnelDialog.close();
    renderPersonnel();
  } catch (error) { showError(error); }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const template = exerciseTemplates.find((item) => item.id === data.get("template"));
  if (!template) return;
  const shift = {
    id: editingId || crypto.randomUUID(),
    recurring: false,
    weekday: null,
    date: data.get("date"),
    location: data.get("location"),
    title: template.title,
    description: data.get("description").trim(),
    start: data.get("start"),
    end: data.get("end")
  };

  try {
    const result = await db.from("brandweer_shifts").upsert(shift).select().single();
    if (result.error) throw result.error;
    shifts = [...shifts.filter((item) => item.id !== shift.id), result.data];
    closeDialog();
    render();
  } catch (error) { showError(error); }
});

deleteShiftButton.addEventListener("click", async () => {
  if (!editingId) return;
  try {
    const result = await db.from("brandweer_shifts").delete().eq("id", editingId).select();
    if (result.error) throw result.error;
    if (!result.data.length) throw new Error("De oefening kon niet worden verwijderd.");
    shifts = shifts.filter((shift) => shift.id !== editingId);
    closeDialog();
    render();
  } catch (error) { showError(error); }
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) closeDialog();
});

async function logout(event) {
  event.preventDefault();
  const { error } = await db.auth.signOut();
  if (error) return showError(error);
  location.replace("login.html");
}
document.querySelector("#logoutLink").addEventListener("click", logout);
document.querySelector("#errorLogout").addEventListener("click", logout);

async function loadData() {
  const results = await Promise.all([
    db.from("brandweer_shifts").select(),
    db.from("brandweer_personnel").select(),
    db.from("brandweer_templates").select()
  ]);
  const failure = results.find((result) => result.error);
  if (failure) throw failure.error;
  [shifts, personnel, exerciseTemplates] = results.map((result) => result.data);
  render();
  renderPersonnel();
  renderExerciseLibrary();
  renderShiftTemplateOptions();
}

function localArray(key, fallback) {
  const value = localStorage.getItem(key);
  if (value === null) return fallback;
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error(`Ongeldige lokale gegevens: ${key}`);
  return parsed;
}

document.querySelector("#importButton").addEventListener("click", async () => {
  const missing = [
    ["brandweer-personnel", "personeel"],
    ["brandweer-exercise-templates", "oefeningenbibliotheek"],
    ["brandweer-shifts", "rooster"]
  ].filter(([key]) => localStorage.getItem(key) === null).map(([, label]) => label);
  const examples = missing.length ? `\n\nGeen lokaal opgeslagen gegevens voor: ${missing.join(", ")}. Hiervoor worden de oorspronkelijke voorbeelden gebruikt.` : "";
  if (!confirm(`Zet de gegevens van ${location.origin} in deze browser over naar een lege database? Lokale gegevens blijven bewaard.${examples}`)) return;
  const button = document.querySelector("#importButton");
  button.disabled = true;
  try {
    const people = localArray("brandweer-personnel", samplePersonnel);
    const templates = localArray("brandweer-exercise-templates", sampleExerciseTemplates);
    const localShifts = localArray("brandweer-shifts", sampleShifts).map((shift) => ({
      id: shift.id, recurring: !!shift.recurring, weekday: shift.recurring ? shift.weekday : null,
      date: shift.recurring ? null : shift.date, location: shift.location, title: shift.title,
      description: shift.description || "", start: shift.start, end: shift.end
    }));
    const attendance = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key.startsWith("exercise-attendance-")) continue;
      const match = /^exercise-attendance-(.+)-(\d{4}-\d{2}-\d{2})$/.exec(key);
      if (!match) throw new Error(`Ongeldige aanwezigheidsgegevens: ${key}`);
      const saved = JSON.parse(localStorage.getItem(key));
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) throw new Error(`Ongeldige aanwezigheidsgegevens: ${key}`);
      for (const [personId, status] of Object.entries(saved)) {
        attendance.push({ shift_id: match[1], date: match[2], person_id: personId, status });
      }
    }
    const result = await db.rpc("brandweer_import", { people, templates, shifts: localShifts, attendance });
    if (result.error) throw result.error;
    await loadData();
    button.hidden = true;
    alert("De lokale gegevens zijn overgezet. De oorspronkelijke gegevens zijn bewaard.");
  } catch (error) { showError(error); }
  finally { button.disabled = false; }
});

async function initialize() {
  const member = await requireMember();
  if (!member) return;
  isPlanner = member.role === "planner";
  document.querySelector(".profile-copy strong").textContent = member.user.email || "Ingelogd";
  document.querySelector(".profile-copy span").textContent = isPlanner ? "Planner" : "Lid";
  document.querySelector('[data-view="roster-maker"]').hidden = !isPlanner;
  document.querySelector('[data-view="requests"]').hidden = !isPlanner;
  document.querySelector("#addPersonnelButton").hidden = !isPlanner;
  document.querySelector("#addExerciseButton").hidden = !isPlanner;
  await loadData();
  document.querySelector("#appContent").hidden = false;
  document.querySelector("#importButton").hidden = !isPlanner || !!(shifts.length || personnel.length || exerciseTemplates.length);
}

initialize().catch((error) => {
  console.error(error);
  const message = document.querySelector("#appError");
  message.textContent = `De gegevens konden niet worden geladen: ${error.message}`;
  message.hidden = false;
  document.querySelector("#errorLogout").hidden = false;
});
