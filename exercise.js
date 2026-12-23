const params = new URLSearchParams(window.location.search);
const exerciseId = params.get("id") || "weekly-exercise";
const exerciseDate = params.get("date") || "";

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

function loadPersonnel() {
  try {
    const saved = JSON.parse(localStorage.getItem("brandweer-personnel"));
    return Array.isArray(saved) && saved.length ? saved : samplePersonnel;
  } catch {
    return samplePersonnel;
  }
}

const personnel = loadPersonnel();
const storageKey = `exercise-attendance-${exerciseId}-${exerciseDate}`;
let attendance = loadAttendance();

function loadAttendance() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

function saveAttendance() {
  localStorage.setItem(storageKey, JSON.stringify(attendance));
}

function formatDate(dateKey) {
  if (!dateKey) return "Woensdag";
  const date = new Date(`${dateKey}T12:00:00`);
  return new Intl.DateTimeFormat("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
}

function initials(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

document.querySelector("#exerciseTitle").textContent = params.get("title") || "Woensdagoefening";
document.querySelector("#exerciseDate").textContent = formatDate(exerciseDate);
document.querySelector("#exerciseLocation").textContent = params.get("location") || "Post 1";
document.querySelector("#exerciseTime").textContent =
  `${params.get("start") || "19:00"} - ${params.get("end") || "23:00"}`;
document.querySelector("#exerciseDescription").textContent =
  params.get("description") || "Geen aanvullende informatie.";

function setAttendance(personId, status) {
  attendance[personId] = status;
  saveAttendance();
  renderAttendance();
}

function attendanceFor(person) {
  return attendance[person.id] ?? "present";
}

function renderAttendance() {
  const present = personnel.filter((person) => attendanceFor(person) === "present");
  const absent = personnel.filter((person) => attendanceFor(person) === "absent");

  document.querySelector("#presentCount").textContent = present.length;
  document.querySelector("#absentCount").textContent = absent.length;
  document.querySelector("#attendanceCount").textContent = present.length;
  document.querySelector("#personnelCount").textContent = personnel.length;

  document.querySelector("#presentList").innerHTML = present.map((person) =>
    `<div class="attendance-person"><span class="mini-avatar">${initials(person.name)}</span><span>${escapeHtml(person.name)}</span></div>`
  ).join("") || `<p class="empty-state">Nog niemand aanwezig gemeld.</p>`;

  document.querySelector("#absentList").innerHTML = absent.map((person) =>
    `<div class="attendance-person"><span class="mini-avatar">${initials(person.name)}</span><span>${escapeHtml(person.name)}</span></div>`
  ).join("") || `<p class="empty-state">Nog niemand afwezig gemeld.</p>`;

  renderPersonnelList();
}

function renderPersonnelList() {
  const search = document.querySelector("#attendanceSearch").value.trim().toLowerCase();
  const filtered = personnel.filter((person) =>
    `${person.name} ${person.role}`.toLowerCase().includes(search)
  );

  document.querySelector("#attendancePersonnel").innerHTML = filtered.map((person) => {
    const status = attendanceFor(person);
    return `
      <article class="attendance-person-row">
        <span class="mini-avatar">${initials(person.name)}</span>
        <div class="attendance-person-info">
          <strong>${escapeHtml(person.name)}</strong>
          <span>${escapeHtml(person.role)}</span>
        </div>
        <div class="attendance-actions">
          <button type="button" class="${status === "present" ? "selected-present" : ""}" data-status="present" data-person="${person.id}">Aanwezig</button>
          <button type="button" class="${status === "absent" ? "selected-absent" : ""}" data-status="absent" data-person="${person.id}">Afwezig</button>
        </div>
      </article>
    `;
  }).join("");

  document.querySelectorAll("[data-status]").forEach((button) => {
    button.addEventListener("click", () => setAttendance(button.dataset.person, button.dataset.status));
  });
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

document.querySelector("#attendanceSearch").addEventListener("input", renderPersonnelList);

renderAttendance();
