const params = new URLSearchParams(location.search);
const exerciseId = params.get("id");
const exerciseDate = params.get("date");
let personnel = [];
let attendance = {};
let isPlanner = false;

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = String(value);
  return element.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function initials(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function attendanceFor(person) {
  return attendance[person.id] ?? "present";
}

async function setAttendance(personId, status) {
  try {
    const result = await db.from("brandweer_attendance").upsert({
      shift_id: exerciseId, date: exerciseDate, person_id: personId, status
    }).select().single();
    if (result.error) throw result.error;
    attendance[personId] = result.data.status;
    renderAttendance();
  } catch (error) { showError(error); }
}

function renderAttendance() {
  const present = personnel.filter((person) => attendanceFor(person) === "present");
  const absent = personnel.filter((person) => attendanceFor(person) === "absent");
  document.querySelector("#presentCount").textContent = present.length;
  document.querySelector("#absentCount").textContent = absent.length;
  document.querySelector("#attendanceCount").textContent = present.length;
  document.querySelector("#personnelCount").textContent = personnel.length;
  const personMarkup = (person) =>
    `<div class="attendance-person"><span class="mini-avatar">${escapeHtml(initials(person.name))}</span><span>${escapeHtml(person.name)}</span></div>`;
  document.querySelector("#presentList").innerHTML = present.map(personMarkup).join("") || `<p class="empty-state">Nog niemand aanwezig gemeld.</p>`;
  document.querySelector("#absentList").innerHTML = absent.map(personMarkup).join("") || `<p class="empty-state">Nog niemand afwezig gemeld.</p>`;
  renderPersonnelList();
}

function renderPersonnelList() {
  const search = document.querySelector("#attendanceSearch").value.trim().toLowerCase();
  const filtered = personnel.filter((person) => `${person.name} ${person.role}`.toLowerCase().includes(search));
  document.querySelector("#attendancePersonnel").innerHTML = filtered.map((person) => {
    const status = attendanceFor(person);
    return `
      <article class="attendance-person-row">
        <span class="mini-avatar">${escapeHtml(initials(person.name))}</span>
        <div class="attendance-person-info">
          <strong>${escapeHtml(person.name)}</strong>
          <span>${escapeHtml(person.role)}</span>
        </div>
        <div class="attendance-actions">
          <button type="button" class="${status === "present" ? "selected-present" : ""}" data-status="present" data-person="${escapeHtml(person.id)}" ${isPlanner ? "" : "disabled"}>Aanwezig</button>
          <button type="button" class="${status === "absent" ? "selected-absent" : ""}" data-status="absent" data-person="${escapeHtml(person.id)}" ${isPlanner ? "" : "disabled"}>Afwezig</button>
        </div>
      </article>
    `;
  }).join("");
  document.querySelectorAll("[data-status]").forEach((button) => {
    button.addEventListener("click", () => setAttendance(button.dataset.person, button.dataset.status));
  });
}

document.querySelector("#attendanceSearch").addEventListener("input", renderPersonnelList);

async function initialize() {
  const member = await requireMember();
  if (!member) return;
  isPlanner = member.role === "planner";
  if (!exerciseId || !/^\d{4}-\d{2}-\d{2}$/.test(exerciseDate || "")) {
    throw new Error("Ongeldige oefening of datum.");
  }
  const results = await Promise.all([
    db.from("brandweer_shifts").select().eq("id", exerciseId).maybeSingle(),
    db.from("brandweer_personnel").select(),
    db.from("brandweer_attendance").select().eq("shift_id", exerciseId).eq("date", exerciseDate)
  ]);
  const failure = results.find((result) => result.error);
  if (failure) throw failure.error;
  const shift = results[0].data;
  if (!shift) throw new Error("Deze oefening bestaat niet meer.");
  const date = new Date(`${exerciseDate}T12:00:00`);
  const dateParts = exerciseDate.split("-").map(Number);
  if (Number.isNaN(date.getTime()) || date.getFullYear() !== dateParts[0] ||
      date.getMonth() + 1 !== dateParts[1] || date.getDate() !== dateParts[2] ||
      (shift.recurring ? date.getDay() !== shift.weekday : shift.date !== exerciseDate)) {
    throw new Error("Deze oefening staat niet op de opgegeven datum gepland.");
  }
  personnel = results[1].data;
  attendance = Object.fromEntries(results[2].data.map((row) => [row.person_id, row.status]));
  document.querySelector("#exerciseTitle").textContent = shift.title;
  document.querySelector("#exerciseDate").textContent = new Intl.DateTimeFormat("nl-NL", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(date);
  document.querySelector("#exerciseLocation").textContent = shift.location;
  document.querySelector("#exerciseTime").textContent = `${shift.start} - ${shift.end}`;
  document.querySelector("#exerciseDescription").textContent = shift.description || "Geen aanvullende informatie.";
  renderAttendance();
  document.querySelector(".detail-content").hidden = false;
}

initialize().catch((error) => {
  console.error(error);
  const message = document.querySelector("#detailError");
  message.textContent = `De oefening kon niet worden geladen: ${error.message}`;
  message.hidden = false;
});
