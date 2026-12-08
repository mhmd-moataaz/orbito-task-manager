// app.js
// Main logic: show tasks, add, edit, delete, search, filter, sort.

// ---------- 1. State (the data the page is built from) ----------
let tasks = loadTasks();       // all tasks, loaded from LocalStorage
let editingId = null;          // id of the task being edited (null = adding a new one)
let deleteId = null;           // id of the task waiting for delete confirmation

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

// ---------- 2. Shortcuts to page elements ----------
const $ = (id) => document.getElementById(id);
const taskList = $("board");   // the whole board (used for click events)
const taskDialog = $("taskDialog");
const confirmDialog = $("confirmDialog");

// ---------- 3. Small helper functions ----------

// Today as "YYYY-MM-DD" in local time (same format as the date input).
function todayString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

// A task is overdue if it has a due date in the past and is not completed.
function isOverdue(task) {
  return task.status !== "Completed" && task.dueDate && task.dueDate < todayString();
}

// Make text safe before putting it in HTML (stops users injecting HTML code).
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateString) {
  if (!dateString) return "No due date";
  const [y, m, d] = dateString.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Small message at the bottom of the screen.
let toastTimer;
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

// Save to LocalStorage, then redraw the page.
function commit(animate = false) {
  saveTasks(tasks);
  render(animate);
}

// ---------- 4. Drawing the page ----------

// Apply search + filters + sort and return the tasks to show.
function getVisibleTasks() {
  const search = $("searchInput").value.trim().toLowerCase();
  const status = $("statusFilter").value;
  const priority = $("priorityFilter").value;
  const sort = $("sortSelect").value;

  const result = tasks.filter((t) =>
    t.title.toLowerCase().includes(search) &&
    (status === "all" || t.status === status) &&
    (priority === "all" || t.priority === priority)
  );

  if (sort === "newest") result.sort((a, b) => b.createdAt - a.createdAt);
  if (sort === "title") result.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "priority") result.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  if (sort === "due") {
    // Tasks without a due date go to the end.
    result.sort((a, b) => (a.dueDate || "9999-99-99").localeCompare(b.dueDate || "9999-99-99"));
  }
  return result;
}

// Animate a number from its old value to the new one (the "count up" effect).
function countTo(element, target) {
  const start = Number(element.textContent) || 0;
  if (start === target) return;
  const steps = 15;
  let step = 0;
  const timer = setInterval(() => {
    step++;
    element.textContent = Math.round(start + ((target - start) * step) / steps);
    if (step === steps) clearInterval(timer);
  }, 25);
}

// Little colored paper pieces that fall when you complete a task.
function launchConfetti() {
  const colors = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#3b82f6"];
  for (let i = 0; i < 36; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
    piece.style.animationDelay = Math.random() * 0.4 + "s";
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 2200);   // clean up after the animation
  }
}

// Update the dashboard numbers and the progress bar.
function renderDashboard() {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "Completed").length;
  const inProgress = tasks.filter((t) => t.status === "In Progress").length;
  const overdue = tasks.filter(isOverdue).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  countTo($("statTotal"), total);
  countTo($("statDone"), done);
  countTo($("statProgress"), inProgress);
  countTo($("statOverdue"), overdue);
  // The ring is a circle whose "dash" gets shorter as progress grows.
  const circumference = 2 * Math.PI * 52;
  $("ringFg").style.strokeDasharray = circumference;
  $("ringFg").style.strokeDashoffset = circumference * (1 - percent / 100);
  $("progressText").textContent = percent + "%";
}

// Build the HTML for one task card.
function taskCardHtml(task, index, animate) {
  const done = task.status === "Completed";
  const overdue = isOverdue(task);
  const classes = ["task", "p-" + task.priority.toLowerCase()];
  if (animate) classes.push("enter");
  if (done) classes.push("is-done");
  if (overdue) classes.push("is-overdue");
  return `
    <article class="${classes.join(" ")}" draggable="true" data-id="${task.id}" style="--i:${index}">
      <div class="task-top">
        <input type="checkbox" class="check" ${done ? "checked" : ""}
               aria-label="Mark complete" title="Mark complete" data-action="toggle" />
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        <span class="badge priority-${task.priority.toLowerCase()}">${task.priority}</span>
      </div>
      ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ""}
      <div class="due ${overdue ? "due-overdue" : ""}">${overdue ? "Overdue: " : "Due: "}${formatDate(task.dueDate)}</div>
      <div class="task-actions">
        <select data-action="status" aria-label="Change status">
          ${["Pending", "In Progress", "Completed"]
            .map((s) => `<option ${s === task.status ? "selected" : ""}>${s}</option>`).join("")}
        </select>
        <button class="btn btn-small" data-action="edit">Edit</button>
        <button class="btn btn-small btn-danger-outline" data-action="delete">Delete</button>
      </div>
    </article>`;
}

// Draw the board: one column per status (or an empty-state message).
// animate = true  -> cards pop in one after another
// animate = false -> redraw quietly (used for small changes like a status change)
function renderList(animate = true) {
  const visible = getVisibleTasks();
  const columns = {
    "Pending": { box: $("colPending"), count: $("countPending") },
    "In Progress": { box: $("colInProgress"), count: $("countInProgress") },
    "Completed": { box: $("colCompleted"), count: $("countCompleted") },
  };

  // Big empty-state message when there is nothing to show.
  const empty = $("emptyState");
  empty.hidden = visible.length > 0;
  taskList.hidden = visible.length === 0;
  if (visible.length === 0) {
    const noTasksAtAll = tasks.length === 0;
    empty.innerHTML = `
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="8" width="40" height="48" rx="6"/><path d="M22 24h20M22 34h20M22 44h10"/></svg>
      <h3>${noTasksAtAll ? "No tasks yet" : "No tasks match your search or filters"}</h3>
      <p>${noTasksAtAll ? 'Click "+ New Task" to create your first task.' : "Try a different word or clear the filters."}</p>`;
    Object.values(columns).forEach((c) => { c.box.innerHTML = ""; c.count.textContent = 0; });   // clear old cards
    return;
  }

  // Fill each column with the cards that have its status.
  Object.keys(columns).forEach((status) => {
    const list = visible.filter((t) => t.status === status);
    columns[status].count.textContent = list.length;
    columns[status].box.innerHTML = list.length
      ? list.map((t, i) => taskCardHtml(t, i, animate)).join("")
      : '<p class="col-empty">Nothing here</p>';
  });
}

function render(animate = true) {
  renderDashboard();
  renderList(animate);
}

// ---------- 5. Add / Edit ----------

function openTaskDialog(task) {
  editingId = task ? task.id : null;
  $("dialogTitle").textContent = task ? "Edit Task" : "Add Task";
  $("titleInput").value = task ? task.title : "";
  $("descInput").value = task ? task.description : "";
  $("priorityInput").value = task ? task.priority : "Medium";
  $("statusInput").value = task ? task.status : "Pending";
  $("dueInput").value = task ? task.dueDate : "";
  $("titleError").textContent = "";
  taskDialog.showModal();
  $("titleInput").focus();
}

function handleFormSubmit(event) {
  event.preventDefault();
  const title = $("titleInput").value.trim();

  // Validation: the title is required.
  if (title === "") {
    $("titleError").textContent = "Please enter a task title.";
    taskDialog.classList.remove("shake");
    void taskDialog.offsetWidth;            // restart the animation
    taskDialog.classList.add("shake");
    $("titleInput").focus();
    return;
  }

  const data = {
    title,
    description: $("descInput").value.trim(),
    priority: $("priorityInput").value,
    status: $("statusInput").value,
    dueDate: $("dueInput").value,
  };

  if (editingId) {
    // Edit: find the task and overwrite its fields.
    const task = tasks.find((t) => t.id === editingId);
    Object.assign(task, data);
    showToast("Task updated");
  } else {
    // Add: create a new task with a unique id.
    tasks.push({ id: String(Date.now()) + Math.random().toString(16).slice(2, 6), createdAt: Date.now(), ...data });
    showToast("Task added");
  }
  taskDialog.close();
  commit(!editingId);   // slide-in animation only when a new task was added
}

// ---------- 6. Actions on a task card (event delegation) ----------
// One listener on the list handles all buttons, even for cards created later.

taskList.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const id = el.closest(".task").dataset.id;
  const task = tasks.find((t) => t.id === id);

  if (el.dataset.action === "edit") openTaskDialog(task);
  if (el.dataset.action === "delete") {
    deleteId = id;
    $("confirmText").textContent = `"${task.title}" will be removed permanently.`;
    confirmDialog.showModal();
  }
  if (el.dataset.action === "toggle") {
    // Checkbox: checked -> Completed, unchecked -> back to Pending.
    task.status = el.checked ? "Completed" : "Pending";
    if (el.checked) launchConfetti();
    commit();
  }
});

taskList.addEventListener("change", (event) => {
  if (event.target.dataset.action !== "status") return;
  const id = event.target.closest(".task").dataset.id;
  tasks.find((t) => t.id === id).status = event.target.value;
  if (event.target.value === "Completed") launchConfetti();
  commit();
  showToast("Status changed");
});

// ---------- 7. Delete confirmation ----------
$("confirmYes").addEventListener("click", () => {
  confirmDialog.close();
  const card = document.querySelector(`.task[data-id="${deleteId}"]`);
  if (card) card.classList.add("removing");          // play the slide-out animation
  const idToDelete = deleteId;
  setTimeout(() => {                                 // then really delete after it ends
    tasks = tasks.filter((t) => t.id !== idToDelete);
    commit();
    showToast("Task deleted");
  }, 350);
});
$("confirmNo").addEventListener("click", () => confirmDialog.close());

// ---------- 8. Other page events ----------
$("addBtn").addEventListener("click", () => openTaskDialog(null));
$("cancelBtn").addEventListener("click", () => taskDialog.close());
$("taskForm").addEventListener("submit", handleFormSubmit);

["searchInput", "statusFilter", "priorityFilter", "sortSelect"].forEach((id) => {
  $(id).addEventListener("input", () => renderList(true));
});

// ---------- 9. Extra: dark mode (remembered in LocalStorage) ----------
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  $("themeBtn").textContent = theme === "dark" ? "Light mode" : "Dark mode";
}
$("themeBtn").addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  localStorage.setItem("miniTaskManager.theme", next);
  applyTheme(next);
});
applyTheme(localStorage.getItem("miniTaskManager.theme") ||
  "dark");

// ---------- 10. Extra: keyboard shortcuts ----------
document.addEventListener("keydown", (event) => {
  const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
  if (typing || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key.toLowerCase() === "n") { event.preventDefault(); openTaskDialog(null); }
  if (event.key === "/") { event.preventDefault(); $("searchInput").focus(); }
});

// ---------- 10b. Extra: drag and drop a card to another column ----------
taskList.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".task");
  if (!card) return;
  event.dataTransfer.setData("text/plain", card.dataset.id);
  card.classList.add("dragging");
  card.style.transform = "";
});
taskList.addEventListener("dragend", () => {
  document.querySelectorAll(".dragging, .drag-over").forEach((el) => el.classList.remove("dragging", "drag-over"));
});
taskList.addEventListener("dragover", (event) => {
  const column = event.target.closest(".column");
  if (!column) return;
  event.preventDefault();                       // this allows dropping here
  document.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
  column.classList.add("drag-over");
});
taskList.addEventListener("drop", (event) => {
  const column = event.target.closest(".column");
  if (!column) return;
  event.preventDefault();
  const task = tasks.find((t) => t.id === event.dataTransfer.getData("text/plain"));
  if (task && task.status !== column.dataset.status) {
    task.status = column.dataset.status;        // the column decides the new status
    if (task.status === "Completed") launchConfetti();
    commit();
    showToast("Moved to " + task.status);
  }
  document.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
});

// ---------- 11. Start ----------
render();
