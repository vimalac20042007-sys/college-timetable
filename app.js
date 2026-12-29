const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const PERIODS = [
  { start: "09:00", end: "10:00", label: "9:00 AM" },
  { start: "10:00", end: "11:00", label: "10:00 AM" },
  { start: "11:00", end: "12:00", label: "11:00 AM" },
  { start: "12:00", end: "13:00", label: "12:00 PM" },
  { start: "13:00", end: "14:00", label: "Lunch" },
  { start: "14:00", end: "15:00", label: "2:00 PM" },
  { start: "15:00", end: "16:00", label: "3:00 PM" },
];
const STORAGE_KEY = "campusgrid-timetable-v1";
const COLORS = ["lecture", "lab", "tutorial"];
const sampleClasses = [
  { id: "seed-1", subject: "Data Structures", day: 0, period: 0, room: "Block A · 204", instructor: "Dr. Sharma", type: "lecture" },
  { id: "seed-2", subject: "Discrete Mathematics", day: 0, period: 2, room: "Block B · 108", instructor: "Prof. Mehta", type: "lecture" },
  { id: "seed-3", subject: "Programming Lab", day: 0, period: 5, room: "Computer Lab 2", instructor: "", type: "lab" },
  { id: "seed-4", subject: "Database Systems", day: 1, period: 1, room: "Block A · 203", instructor: "Dr. Nair", type: "lecture" },
  { id: "seed-5", subject: "Operating Systems", day: 1, period: 3, room: "Block C · 102", instructor: "Prof. Rao", type: "tutorial" },
  { id: "seed-6", subject: "Computer Networks", day: 1, period: 6, room: "Block B · 301", instructor: "", type: "lecture" },
  { id: "seed-7", subject: "Database Lab", day: 2, period: 0, room: "Computer Lab 1", instructor: "Ms. Iyer", type: "lab" },
  { id: "seed-8", subject: "Data Structures", day: 2, period: 3, room: "Block A · 204", instructor: "Dr. Sharma", type: "lecture" },
  { id: "seed-9", subject: "Discrete Mathematics", day: 3, period: 1, room: "Block B · 108", instructor: "Prof. Mehta", type: "tutorial" },
  { id: "seed-10", subject: "Operating Systems", day: 3, period: 5, room: "Block C · 102", instructor: "Prof. Rao", type: "lecture" },
  { id: "seed-11", subject: "Computer Networks", day: 4, period: 0, room: "Block B · 301", instructor: "", type: "lecture" },
  { id: "seed-12", subject: "Database Systems", day: 4, period: 2, room: "Block A · 203", instructor: "Dr. Nair", type: "lecture" },
  { id: "seed-13", subject: "Project Workshop", day: 5, period: 1, room: "Innovation Hub", instructor: "Ms. Iyer", type: "lab" },
];

const grid = document.querySelector("#timetable-grid");
const dialog = document.querySelector("#class-dialog");
const form = document.querySelector("#class-form");
const errorMessage = document.querySelector("#form-error");
let classes = loadClasses();
let activeView = "week";
let toastTimer;

function loadClasses() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return [...sampleClasses];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Saved timetable data is invalid.");
    return parsed;
  } catch (error) {
    console.error("Could not load the saved timetable.", error);
    return [...sampleClasses];
  }
}

function saveClasses() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(classes));
  } catch (error) {
    console.error("Could not save the timetable.", error);
    showToast("Couldn't save changes in this browser.");
  }
}

function localMonday(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const weekday = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - weekday);
  return monday;
}

function formatWeek(monday) {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const options = { month: "short", day: "numeric" };
  const first = monday.toLocaleDateString("en-US", options);
  const last = sunday.toLocaleDateString("en-US", { ...options, year: "numeric" });
  return `${first} – ${last}`;
}

function formatTime(time) {
  const [hourText, minute] = time.split(":");
  const hour = Number(hourText);
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? "AM" : "PM"}`;
}

function getTodayDayIndex() {
  const day = new Date().getDay();
  return day === 0 ? -1 : day - 1;
}

function render() {
  const monday = localMonday(new Date());
  const todayIndex = getTodayDayIndex();
  const daysToShow = activeView === "today"
    ? [todayIndex >= 0 ? todayIndex : null]
    : DAYS.map((_, index) => index);
  const dateLabels = daysToShow.map((dayIndex) => {
    const date = dayIndex === null ? new Date() : new Date(monday);
    if (dayIndex !== null) date.setDate(monday.getDate() + dayIndex);
    return { dayIndex, date, isToday: dayIndex === todayIndex || (dayIndex === null && todayIndex < 0) };
  });
  document.querySelector("#week-date").textContent = formatWeek(monday);

  grid.style.gridTemplateColumns = `67px repeat(${dateLabels.length}, minmax(100px, 1fr))`;
  grid.replaceChildren();
  const blank = document.createElement("div");
  blank.className = "time-head";
  grid.append(blank);

  dateLabels.forEach(({ dayIndex, date, isToday }) => {
    const head = document.createElement("div");
    const dayName = dayIndex === null ? "Sunday" : DAYS[dayIndex];
    head.className = `day-head${isToday ? " today" : ""}`;
    head.innerHTML = `<span class="day-name">${dayName.slice(0, 3).toUpperCase()}</span><span class="day-date">${date.getDate()}</span>`;
    grid.append(head);
  });

  PERIODS.forEach((period, periodIndex) => {
    const isLunch = periodIndex === 4;
    const time = document.createElement("div");
    time.className = `time-cell${isLunch ? " lunch-time" : ""}`;
    time.textContent = isLunch ? "" : period.label;
    grid.append(time);

    dateLabels.forEach(({ dayIndex }) => {
      const cell = document.createElement("div");
      cell.className = `slot-cell${isLunch ? " lunch" : ""}`;
      if (isLunch) {
        cell.innerHTML = '<span class="lunch-note">lunch break</span>';
      } else {
        const classItem = classes.find((item) => item.day === dayIndex && item.period === periodIndex);
        if (classItem) cell.append(createClassCard(classItem, period));
        else cell.innerHTML = '<div class="empty-cell"></div>';
      }
      grid.append(cell);
    });
  });
  updateSummary();
}

function createClassCard(item, period) {
  const card = document.createElement("article");
  card.className = `class-card ${COLORS.includes(item.type) ? item.type : "lecture"}`;
  card.setAttribute("aria-label", `${item.subject}, ${period.start} to ${period.end}, ${item.room}`);
  const subject = document.createElement("span");
  subject.className = "class-subject";
  subject.textContent = item.subject;
  const room = document.createElement("span");
  room.className = "class-room";
  room.textContent = `${formatTime(period.start)} – ${formatTime(period.end)} · ${item.room}`;
  card.append(subject, room);
  if (item.instructor) {
    const instructor = document.createElement("span");
    instructor.className = "class-instructor";
    instructor.textContent = item.instructor;
    card.append(instructor);
  }
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete-class";
  remove.setAttribute("aria-label", `Remove ${item.subject}`);
  remove.title = "Remove class";
  remove.textContent = "×";
  remove.addEventListener("click", () => removeClass(item.id));
  card.append(remove);
  return card;
}

function updateSummary() {
  const today = getTodayDayIndex();
  const todayClasses = today >= 0 ? classes.filter((item) => item.day === today).length : 0;
  const activeDays = new Set(classes.map((item) => item.day)).size;
  document.querySelector("#week-classes").textContent = classes.length;
  document.querySelector("#today-classes").textContent = todayClasses;
  document.querySelector("#today-count").textContent = todayClasses;
  document.querySelector("#study-days").textContent = activeDays;
  document.querySelector("#today-label").textContent = today < 0 ? "Enjoy your day" : todayClasses ? "You've got this, one class at a time" : "A little breathing room today";
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function openDialog() {
  errorMessage.textContent = "";
  form.reset();
  const today = getTodayDayIndex();
  if (today >= 0) document.querySelector("#day").value = String(today);
  dialog.showModal();
  document.querySelector("#subject").focus();
}

function removeClass(id) {
  const item = classes.find((entry) => entry.id === id);
  if (!item) return;
  classes = classes.filter((entry) => entry.id !== id);
  saveClasses();
  render();
  showToast(`${item.subject} removed from your timetable.`);
}

function setupFormOptions() {
  const daySelect = document.querySelector("#day");
  DAYS.forEach((day, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = day;
    daySelect.append(option);
  });
  const periodSelect = document.querySelector("#period");
  PERIODS.forEach((period, index) => {
    if (index === 4) return;
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${formatTime(period.start)} – ${formatTime(period.end)}`;
    periodSelect.append(option);
  });
}

document.querySelector("#open-add").addEventListener("click", openDialog);
document.querySelector("#help-add").addEventListener("click", openDialog);
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#cancel-dialog").addEventListener("click", () => dialog.close());
function setView(view) {
  activeView = view;
  const todaySelected = view === "today";
  const todayButton = document.querySelector("#today-view");
  const weekButton = document.querySelector(".view-option:not(#today-view)");
  todayButton.classList.toggle("selected", todaySelected);
  weekButton.classList.toggle("selected", !todaySelected);
  todayButton.setAttribute("aria-pressed", String(todaySelected));
  weekButton.setAttribute("aria-pressed", String(!todaySelected));
  document.querySelector('.nav-link[href="#today"]').classList.toggle("active", todaySelected);
  document.querySelector('.nav-link[href="#timetable"]').classList.toggle("active", !todaySelected);
  render();
}

document.querySelector("#go-today").addEventListener("click", () => setView("today"));
document.querySelector('.nav-link[href="#today"]').addEventListener("click", (event) => {
  event.preventDefault();
  setView("today");
});
document.querySelector("#today-view").addEventListener("click", () => setView("today"));
document.querySelector(".view-option:not(#today-view)").addEventListener("click", () => setView("week"));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const day = Number(formData.get("day"));
  const period = Number(formData.get("period"));
  if (classes.some((item) => item.day === day && item.period === period)) {
    errorMessage.textContent = `There's already a class scheduled for ${DAYS[day]} at ${PERIODS[period].label}.`;
    return;
  }
  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    subject: String(formData.get("subject")).trim(),
    day,
    period,
    room: String(formData.get("room")).trim(),
    instructor: String(formData.get("instructor")).trim(),
    type: String(formData.get("type")),
  };
  if (!item.subject || !item.room) {
    errorMessage.textContent = "Please enter a subject and room.";
    return;
  }
  classes.push(item);
  saveClasses();
  dialog.close();
  render();
  showToast(`${item.subject} added to your timetable.`);
});

setupFormOptions();
render();
