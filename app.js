'use strict';

// ===== 状態管理 =====
let tasks = JSON.parse(localStorage.getItem('todos') || '[]');
let currentFilter = 'all';
let dragSrcIndex = null;

// ===== DOM =====
const taskInput     = document.getElementById('taskInput');
const addBtn        = document.getElementById('addBtn');
const taskList      = document.getElementById('taskList');
const taskCount     = document.getElementById('taskCount');
const clearBtn      = document.getElementById('clearCompleted');
const themeToggle   = document.getElementById('themeToggle');
const filterBtns    = document.querySelectorAll('.filter-btn');

// ===== テーマ =====
const savedTheme = localStorage.getItem('theme') || 'light';
if (savedTheme === 'dark') applyDark();

themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  themeToggle.textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

function applyDark() {
  document.body.classList.add('dark');
  themeToggle.textContent = '☀️';
}

// ===== タスク操作 =====
function saveTasks() {
  localStorage.setItem('todos', JSON.stringify(tasks));
}

function addTask(text) {
  text = text.trim();
  if (!text) return;
  tasks.push({ id: Date.now(), text, done: false });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) task.done = !task.done;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  render();
}

function updateTaskText(id, newText) {
  newText = newText.trim();
  if (!newText) { deleteTask(id); return; }
  const task = tasks.find(t => t.id === id);
  if (task) task.text = newText;
  saveTasks();
  render();
}

function clearCompleted() {
  tasks = tasks.filter(t => !t.done);
  saveTasks();
  render();
}

// ===== フィルター =====
function getFiltered() {
  if (currentFilter === 'active')    return tasks.filter(t => !t.done);
  if (currentFilter === 'completed') return tasks.filter(t =>  t.done);
  return tasks;
}

// ===== レンダリング =====
function render() {
  const filtered = getFiltered();
  taskList.innerHTML = '';

  if (filtered.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-state';
    li.innerHTML = '<div class="empty-icon">📝</div><p>タスクがありません</p>';
    taskList.appendChild(li);
  } else {
    filtered.forEach((task, filteredIndex) => {
      const li = createTaskElement(task, filteredIndex);
      taskList.appendChild(li);
    });
  }

  // カウント更新
  const activeCount = tasks.filter(t => !t.done).length;
  taskCount.textContent = `${activeCount} 件の未完了`;
}

function createTaskElement(task, filteredIndex) {
  const li = document.createElement('li');
  li.className = 'task-item' + (task.done ? ' done' : '');
  li.draggable = true;
  li.dataset.id = task.id;

  // チェックボタン
  const check = document.createElement('button');
  check.className = 'task-check';
  check.setAttribute('aria-label', task.done ? '未完了に戻す' : '完了にする');
  check.addEventListener('click', () => toggleTask(task.id));

  // テキスト
  const span = document.createElement('span');
  span.className = 'task-text';
  span.textContent = task.text;

  // ダブルクリックで編集
  span.addEventListener('dblclick', () => startEdit(li, task, span));

  // 削除ボタン
  const del = document.createElement('button');
  del.className = 'task-delete';
  del.textContent = '✕';
  del.setAttribute('aria-label', '削除');
  del.addEventListener('click', () => deleteTask(task.id));

  li.appendChild(check);
  li.appendChild(span);
  li.appendChild(del);

  // ドラッグ&ドロップ
  li.addEventListener('dragstart', (e) => {
    dragSrcIndex = tasks.findIndex(t => t.id === task.id);
    li.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });
  li.addEventListener('dragend', () => {
    li.classList.remove('dragging');
    document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over'));
  });
  li.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    li.classList.add('drag-over');
  });
  li.addEventListener('dragleave', () => {
    li.classList.remove('drag-over');
  });
  li.addEventListener('drop', (e) => {
    e.preventDefault();
    const destIndex = tasks.findIndex(t => t.id === task.id);
    if (dragSrcIndex !== null && dragSrcIndex !== destIndex) {
      const [moved] = tasks.splice(dragSrcIndex, 1);
      tasks.splice(destIndex, 0, moved);
      dragSrcIndex = null;
      saveTasks();
      render();
    }
  });

  return li;
}

// ===== インライン編集 =====
function startEdit(li, task, span) {
  const input = document.createElement('input');
  input.className = 'task-edit-input';
  input.type = 'text';
  input.value = task.text;
  li.replaceChild(input, span);
  input.focus();
  input.select();

  const finish = () => {
    updateTaskText(task.id, input.value);
  };
  input.addEventListener('blur', finish);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  { input.blur(); }
    if (e.key === 'Escape') { task.text = task.text; render(); }
  });
}

// ===== イベント =====
addBtn.addEventListener('click', () => {
  addTask(taskInput.value);
  taskInput.value = '';
  taskInput.focus();
});

taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    addTask(taskInput.value);
    taskInput.value = '';
  }
});

clearBtn.addEventListener('click', clearCompleted);

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

// ===== 初期描画 =====
render();
