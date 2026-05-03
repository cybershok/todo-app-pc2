const STORAGE_KEY = 'todo_tasks_v1';

const form = document.getElementById('todo-form');
const taskInput = document.getElementById('task-input');
const prioritySelect = document.getElementById('priority-select');
const list = document.getElementById('task-list');
const formMessage = document.getElementById('form-message');
const remainingCount = document.getElementById('remaining-count');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const clearCompletedBtn = document.getElementById('clear-completed');
const sortSelect = document.getElementById('sort-select');

let tasks = loadTasks();
let currentFilter = 'all';

render();

form.addEventListener('submit', (event) => {
  event.preventDefault();
  addTask();
});

taskInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addTask();
  }
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    updateActiveFilter();
    render();
  });
});

sortSelect.addEventListener('change', render);

clearCompletedBtn.addEventListener('click', () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  render();
});

function addTask() {
  const text = taskInput.value.trim();

  if (!text) {
    showMessage('Введите текст задачи.');
    return;
  }

  if (text.length > 100) {
    showMessage('Максимальная длина задачи: 100 символов.');
    return;
  }

  tasks.push({
    id: crypto.randomUUID(),
    text,
    completed: false,
    priority: prioritySelect.value,
    createdAt: Date.now()
  });

  taskInput.value = '';
  formMessage.textContent = '';
  saveTasks();
  render();
}

function render() {
  list.innerHTML = '';

  const preparedTasks = sortTasks(filterTasks(tasks));

  preparedTasks.forEach((task) => {
    const item = document.createElement('li');
    item.className = 'task-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', 'Отметить задачу выполненной');
    checkbox.addEventListener('change', () => {
      task.completed = checkbox.checked;
      saveTasks();
      render();
    });

    const main = document.createElement('div');
    main.className = 'task-main';

    const textEl = document.createElement('span');
    textEl.className = `task-text${task.completed ? ' completed' : ''}`;
    textEl.textContent = task.text;

    const badges = document.createElement('div');
    badges.className = 'badges';

    const priorityBadge = document.createElement('span');
    priorityBadge.className = `badge priority-${task.priority}`;
    priorityBadge.textContent = `Приоритет: ${priorityLabel(task.priority)}`;

    badges.append(priorityBadge);
    main.append(textEl, badges);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.textContent = 'Редактировать';
    editBtn.addEventListener('click', () => startEdit(task, main, actions));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete';
    deleteBtn.textContent = 'Удалить';
    deleteBtn.addEventListener('click', () => {
      tasks = tasks.filter((entry) => entry.id !== task.id);
      saveTasks();
      render();
    });

    actions.append(editBtn, deleteBtn);
    item.append(checkbox, main, actions);
    list.append(item);
  });

  updateCounter();
}

function startEdit(task, main, actions) {
  const editor = document.createElement('div');
  editor.className = 'task-editor';

  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.maxLength = 100;
  editInput.value = task.text;

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.textContent = 'Сохранить';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.textContent = 'Отмена';

  function saveEdit() {
    const nextText = editInput.value.trim();

    if (!nextText) {
      showMessage('Текст задачи не может быть пустым.');
      return;
    }

    task.text = nextText;
    formMessage.textContent = '';
    saveTasks();
    render();
  }

  saveBtn.addEventListener('click', saveEdit);
  cancelBtn.addEventListener('click', render);
  editInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveEdit();
    }

    if (event.key === 'Escape') {
      render();
    }
  });

  editor.append(editInput, saveBtn, cancelBtn);
  main.replaceChildren(editor);
  actions.replaceChildren();
  editInput.focus();
}

function filterTasks(items) {
  if (currentFilter === 'active') {
    return items.filter((task) => !task.completed);
  }

  if (currentFilter === 'completed') {
    return items.filter((task) => task.completed);
  }

  return items;
}

function sortTasks(items) {
  const sorted = [...items];

  switch (sortSelect.value) {
    case 'created-asc':
      sorted.sort((a, b) => a.createdAt - b.createdAt);
      break;
    case 'alpha-asc':
      sorted.sort((a, b) => a.text.localeCompare(b.text, 'ru'));
      break;
    case 'alpha-desc':
      sorted.sort((a, b) => b.text.localeCompare(a.text, 'ru'));
      break;
    case 'created-desc':
    default:
      sorted.sort((a, b) => b.createdAt - a.createdAt);
      break;
  }

  return sorted;
}

function updateCounter() {
  const activeCount = tasks.filter((task) => !task.completed).length;
  remainingCount.textContent = `Осталось задач: ${activeCount}`;
}

function updateActiveFilter() {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === currentFilter;
    button.classList.toggle('is-active', isActive);
  });
}

function showMessage(message) {
  formMessage.textContent = message;
}

function priorityLabel(priority) {
  switch (priority) {
    case 'high':
      return 'высокий';
    case 'low':
      return 'низкий';
    case 'medium':
    default:
      return 'средний';
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((task) => typeof task?.text === 'string' && typeof task?.completed === 'boolean')
      .map((task) => ({
        id: task.id || crypto.randomUUID(),
        text: task.text.trim(),
        completed: task.completed,
        priority: ['high', 'medium', 'low'].includes(task.priority) ? task.priority : 'medium',
        createdAt: Number(task.createdAt) || Date.now()
      }));
  } catch {
    return [];
  }
}
