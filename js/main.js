const KEY = "KANBAN";
let todo = [];
let inProgress = [];
let done = [];
let modalMode = "add";
let editingId = null;
const modal = document.getElementById("modalProto");
const modalForm = modal.querySelector("form");
function loadData() {
    const raw = localStorage.getItem(KEY);
    if (!raw)
        return;
    try {
        const data = JSON.parse(raw);
        todo = Array.isArray(data.todo) ? data.todo : [];
        inProgress = Array.isArray(data.inProgress) ? data.inProgress : [];
        done = Array.isArray(data.done) ? data.done : [];
    }
    catch {
        todo = [];
        inProgress = [];
        done = [];
    }
}
function save() {
    localStorage.setItem(KEY, JSON.stringify({ todo, inProgress, done }));
}
function getArray(status) {
    if (status === "todo")
        return todo;
    if (status === "in-progress")
        return inProgress;
    return done;
}
function find(id) {
    const pools = [todo, inProgress, done];
    for (const pool of pools) {
        const index = pool.findIndex((t) => t.id === id);
        if (index === -1)
            continue;
        const task = pool[index];
        if (!task)
            continue;
        return { pool, index, task };
    }
    return null;
}
function render() {
    renderCol("todo", todo);
    renderCol("in-progress", inProgress);
    renderCol("done", done);
}
function renderCol(status, list) {
    const listEl = document.querySelector(`[data-col-list="${status}"]`);
    const countEl = document.querySelector(`[data-col-count="${status}"]`);
    const emptyEl = document.querySelector(`[data-col-empty="${status}"]`);
    countEl.textContent = String(list.length);
    if (list.length === 0) {
        emptyEl.classList.remove("d-none");
        listEl.innerHTML = "";
        return;
    }
    emptyEl.classList.add("d-none");
    listEl.innerHTML = list.map((task, i) => cardHTML(task, i + 1)).join("");
}
function cardHTML(task, num) {
    const bulletClass = task.status === "todo" ? "todo" : task.status === "in-progress" ? "prog" : "done";
    const order = num < 10 ? `#00${num}` : num < 100 ? `#0${num}` : `#${num}`;
    return `
  <article class="taskCard card border-0 rounded-4" data-id="${task.id}">
    <div class="card-body p-3">
      <div class="d-flex align-items-center justify-content-between mb-2">
        <div class="d-flex align-items-center gap-2 fw-bold card-number">
          <span class="bullet rounded-circle ${bulletClass}"></span>
          <span>${order}</span>
        </div>

        <div class="d-flex align-items-center gap-3 taskTools">
          <button type="button" class="iconBtn border-0 p-0" data-action="edit">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button type="button" class="iconBtn border-0 p-0" data-action="remove">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>

      <h3 class="text-dark mb-2 fs-6">${escapeHTML(task.title)}</h3>

      <div class="mb-3">
        <span class="badge-priority fw-bold rounded-2 priority ${task.priority}">
          ${task.priority.toUpperCase()}
        </span>
      </div>

      <div class="card-time mb-2">
        <i class="fa-regular fa-clock"></i>
        <span>${timeAgo(task.updatedAt)}</span>
      </div>

      <div class="divider my-2"></div>

      <div class="d-flex justify-content-between align-items-center gap-2">
        ${actionsHTML(task.status)}
      </div>
    </div>
  </article>
  `;
}
function actionsHTML(status) {
    if (status === "todo") {
        return `
      <button class="pillBtn border-0 rounded-3 pillStart" data-action="move" data-to="in-progress" type="button">
        <i class="fa-solid fa-play me-1"></i> Start
      </button>
      <button class="pillBtn border-0 rounded-3 pillComplete" data-action="move" data-to="done" type="button">
        <i class="fa-solid fa-check me-1"></i> Complete
      </button>
    `;
    }
    if (status === "in-progress") {
        return `
      <button class="pillBtn border-0 rounded-3 pillBack" data-action="move" data-to="todo" type="button">
        <i class="fa-solid fa-rotate-left me-1"></i> To Do
      </button>
      <button class="pillBtn border-0 rounded-3 pillComplete" data-action="move" data-to="done" type="button">
        <i class="fa-solid fa-check me-1"></i> Complete
      </button>
    `;
    }
    return `
    <button class="pillBtn pillBack border-0 rounded-3 " data-action="move" data-to="todo" type="button">
      <i class="fa-solid fa-rotate-left me-1"></i> To Do
    </button>
    <button class="pillBtn pillStart border-0 rounded-3 " data-action="move" data-to="in-progress" type="button">
      <i class="fa-solid fa-play me-1"></i> Start
    </button>
  `;
}
function fillModal(task) {
    const titleEl = modal.querySelector("#modalTitle");
    const submitText = modal.querySelector("[data-submit-text]");
    const titleInput = modal.querySelector('input[name="title"]');
    const prioritySelect = modal.querySelector('select[name="priority"]');
    const dueDateInput = modal.querySelector('input[name="dueDate"]');
    const descArea = modal.querySelector('textarea[name="description"]');
    const errTitle = modal.querySelector('[data-err="title"]');
    const descCount = modal.querySelector("#descriptionCount");
    errTitle.classList.add("d-none");
    titleInput.classList.remove("is-invalid");
    if (modalMode === "add") {
        titleEl.textContent = "Create New Task";
        submitText.textContent = "Add Task";
    }
    else {
        titleEl.textContent = "Edit Task";
        submitText.textContent = "Save Changes";
    }
    if (task) {
        titleInput.value = task.title;
        prioritySelect.value = task.priority;
        dueDateInput.value = task.dueDate;
        descArea.value = task.description;
    }
    else {
        titleInput.value = "";
        prioritySelect.value = "medium";
        dueDateInput.value = "";
        descArea.value = "";
    }
    descCount.textContent = String(descArea.value.length);
    descArea.oninput = () => (descCount.textContent = String(descArea.value.length));
    titleInput.focus();
}
function openModalAdd() {
    modalMode = "add";
    editingId = null;
    fillModal(null);
    openModal();
}
function openModalEdit(taskId) {
    modalMode = "edit";
    editingId = taskId;
    const found = find(taskId);
    fillModal(found ? found.task : null);
    openModal();
}
function addTask(data) {
    const t = data.title.trim();
    if (!t)
        return;
    const now = new Date().toISOString();
    const task = {
        id: String(Date.now()),
        title: t,
        description: data.description.trim(),
        dueDate: data.dueDate.trim(),
        status: "todo",
        priority: data.priority,
        createdAt: now,
        updatedAt: now,
    };
    todo.push(task);
    save();
    render();
}
function updateTask(taskId, data) {
    const found = find(taskId);
    if (!found)
        return;
    const t = data.title.trim();
    if (!t)
        return;
    found.task.title = t;
    found.task.priority = data.priority;
    found.task.dueDate = data.dueDate.trim();
    found.task.description = data.description.trim();
    found.task.updatedAt = new Date().toISOString();
    save();
    render();
}
function deleteTask(taskId) {
    const found = find(taskId);
    if (!found)
        return;
    found.pool.splice(found.index, 1);
    save();
    render();
}
function moveTask(taskId, to) {
    const found = find(taskId);
    if (!found)
        return;
    found.pool.splice(found.index, 1);
    found.task.status = to;
    found.task.updatedAt = new Date().toISOString();
    getArray(to).push(found.task);
    save();
    render();
}
document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest('[data-action="open-create"]')) {
        openModalAdd();
        return;
    }
    if (t.closest('[data-action="close"],[data-action="cancel"]')) {
        closeModal();
        return;
    }
    if (t.classList.contains("task-backdrop")) {
        closeModal();
        return;
    }
    const card = t.closest(".taskCard");
    if (!card)
        return;
    const taskId = card.getAttribute("data-id") || "";
    const actionEl = t.closest("[data-action]");
    if (!actionEl)
        return;
    const action = actionEl.getAttribute("data-action");
    if (action === "edit") {
        openModalEdit(taskId);
        return;
    }
    if (action === "remove") {
        if (confirm("Delete this task?"))
            deleteTask(taskId);
        return;
    }
    if (action === "move") {
        const to = actionEl.getAttribute("data-to");
        if (to)
            moveTask(taskId, to);
        return;
    }
});
modalForm.onsubmit = (e) => {
    e.preventDefault();
    const titleInput = modal.querySelector('input[name="title"]');
    const prioritySelect = modal.querySelector('select[name="priority"]');
    const dueDateInput = modal.querySelector('input[name="dueDate"]');
    const descArea = modal.querySelector('textarea[name="description"]');
    const errTitle = modal.querySelector('[data-err="title"]');
    errTitle.classList.add("d-none");
    titleInput.classList.remove("is-invalid");
    const t = titleInput.value.trim();
    if (!t) {
        titleInput.classList.add("is-invalid");
        errTitle.textContent = "Task title is required";
        errTitle.classList.remove("d-none");
        return;
    }
    const data = {
        title: t,
        priority: prioritySelect.value || "medium",
        dueDate: dueDateInput.value.trim(),
        description: descArea.value.trim(),
    };
    if (modalMode === "add")
        addTask(data);
    else if (modalMode === "edit" && editingId)
        updateTask(editingId, data);
    closeModal();
};
function escapeHTML(s) {
    return s.replace(/[&<>"']/g, (c) => {
        const m = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;",
        };
        return m[c] || c;
    });
}
function timeAgo(date) {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60)
        return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60)
        return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24)
        return `${hours} h ago`;
    const days = Math.floor(hours / 24);
    return `${days} d ago`;
}
function openModal() {
    modal.classList.remove("d-none");
}
function closeModal() {
    modal.classList.add("d-none");
}
loadData();
render();
export {};
//# sourceMappingURL=main.js.map