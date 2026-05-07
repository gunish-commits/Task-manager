// ─── STATE ────────────────────────────────────────────────────
let tasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '[]');
let filter = 'all';
let selectedPriority = 'high';

// ─── SAVE TO LOCALSTORAGE ──────────────────────────────────────
function save() {
  localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
}

// ─── SELECT PRIORITY ───────────────────────────────────────────
function selectPriority(p) {
  selectedPriority = p;
  document.querySelectorAll('.priority-btn').forEach(btn => {
    btn.className = 'priority-btn';
    if (btn.dataset.p === p) btn.classList.add(`active-${p}`);
  });
}

// ─── SET FILTER ────────────────────────────────────────────────
function setFilter(f) {
  filter = f;
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.f === f);
  });
  render();
}

// ─── ADD TASK ──────────────────────────────────────────────────
function addTask() {
  const input = document.getElementById('taskInput');
  const title = input.value.trim();

  if (!title) {
    showToast('Please enter a task title');
    return;
  }

  const due = document.getElementById('dueInput').value;
  const tag = document.getElementById('tagInput').value.trim().replace(/^#/, '');

  const task = {
    id: Date.now(),
    title,
    priority: selectedPriority,
    completed: false,
    due: due || null,
    tag: tag || null,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(task);
  save();

  // Clear inputs
  input.value = '';
  document.getElementById('tagInput').value = '';
  document.getElementById('dueInput').value = '';

  render();
  showToast('Task added ✓');
}

// ─── TOGGLE COMPLETE ───────────────────────────────────────────
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  save();
  render();
  showToast(task.completed ? 'Task completed 🎉' : 'Marked as active');
}

// ─── DELETE TASK ───────────────────────────────────────────────
function deleteTask(id) {
  const card = document.getElementById(`task-${id}`);
  if (card) {
    card.style.animation = 'taskOut 0.25s forwards';
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      save();
      render();
    }, 240);
  }
}

// ─── EDIT TASK ─────────────────────────────────────────────────
function editTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const titleEl = document.getElementById(`title-${id}`);
  titleEl.innerHTML = `<input class="task-title-edit" id="edit-${id}" value="${escHtml(task.title)}" />`;

  const editInput = document.getElementById(`edit-${id}`);
  editInput.focus();
  editInput.select();

  function saveEdit() {
    const val = editInput.value.trim();
    if (val) {
      task.title = val;
      save();
    }
    render();
  }

  editInput.addEventListener('blur', saveEdit);
  editInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') render();
  });
}

// ─── CLEAR COMPLETED ───────────────────────────────────────────
function clearCompleted() {
  const count = tasks.filter(t => t.completed).length;
  if (!count) {
    showToast('No completed tasks to clear');
    return;
  }
  tasks = tasks.filter(t => !t.completed);
  save();
  render();
  showToast(`Cleared ${count} completed task${count > 1 ? 's' : ''}`);
}

// ─── TOAST NOTIFICATION ────────────────────────────────────────
let toastTimer;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

// ─── HELPERS ──────────────────────────────────────────────────
function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isOverdue(due) {
  if (!due) return false;
  return new Date(due) < new Date(new Date().toDateString());
}

function formatDate(due) {
  if (!due) return '';
  const d = new Date(due + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

// ─── RENDER ────────────────────────────────────────────────────
function render() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const sort = document.getElementById('sortSelect').value;

  // Filter tasks
  let filtered = tasks.filter(t => {
    if (search && !t.title.toLowerCase().includes(search)) return false;
    if (filter === 'active')    return !t.completed;
    if (filter === 'completed') return t.completed;
    if (filter === 'high')      return t.priority === 'high';
    if (filter === 'medium')    return t.priority === 'medium';
    if (filter === 'low')       return t.priority === 'low';
    return true;
  });

  // Sort tasks
  filtered.sort((a, b) => {
    if (sort === 'newest')   return b.id - a.id;
    if (sort === 'oldest')   return a.id - b.id;
    if (sort === 'priority') return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (sort === 'due') {
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return new Date(a.due) - new Date(b.due);
    }
    if (sort === 'alpha') return a.title.localeCompare(b.title);
    return 0;
  });

  const pending   = filtered.filter(t => !t.completed);
  const completed = filtered.filter(t => t.completed);

  // Render active tasks
  const taskList = document.getElementById('taskList');
  taskList.innerHTML = pending.length
    ? pending.map(t => cardHTML(t)).join('')
    : emptyHTML();

  // Render completed tasks
  const completedList    = document.getElementById('completedList');
  const completedSection = document.getElementById('completedSection');
  if (completed.length) {
    completedList.innerHTML = completed.map(t => cardHTML(t)).join('');
    completedSection.style.display = 'block';
  } else {
    completedSection.style.display = 'none';
  }

  // Update stats
  const total = tasks.length;
  const done  = tasks.filter(t => t.completed).length;

  document.getElementById('totalCount').textContent   = total;
  document.getElementById('doneCount').textContent    = done;
  document.getElementById('pendingCount').textContent = total - done;
  document.getElementById('tasksCount').textContent   = `${filtered.length} task${filtered.length !== 1 ? 's' : ''}`;

  // Update progress bar
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('progressPct').textContent  = pct + '%';
}

// ─── CARD HTML TEMPLATE ────────────────────────────────────────
function cardHTML(t) {
  const overdue = isOverdue(t.due);
  return `
    <div class="task-card priority-${t.priority} ${t.completed ? 'completed' : ''}" id="task-${t.id}">
      <div class="check-wrap">
        <div class="check-box ${t.completed ? 'checked' : ''}" onclick="toggleTask(${t.id})"></div>
      </div>
      <div class="task-content">
        <div class="task-title" id="title-${t.id}">${escHtml(t.title)}</div>
        <div class="task-meta">
          <span class="task-priority">${t.priority}</span>
          ${t.due ? `<span class="task-due ${overdue && !t.completed ? 'overdue' : ''}">📅 ${formatDate(t.due)}${overdue && !t.completed ? ' · overdue' : ''}</span>` : ''}
          ${t.tag ? `<span class="task-tag">#${escHtml(t.tag)}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="action-btn" onclick="editTask(${t.id})" title="Edit">✎</button>
        <button class="action-btn delete" onclick="deleteTask(${t.id})" title="Delete">✕</button>
      </div>
    </div>`;
}

// ─── EMPTY STATE HTML ──────────────────────────────────────────
function emptyHTML() {
  return `
    <div class="empty-state">
      <div class="empty-icon">☁️</div>
      <div class="empty-text">No active tasks — you're all clear!</div>
    </div>`;
}

// ─── KEYBOARD SHORTCUTS ────────────────────────────────────────
document.getElementById('taskInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === '/') {
    e.preventDefault();
    document.getElementById('taskInput').focus();
  }
});

// ─── INIT — seed sample tasks if first time ────────────────────
if (tasks.length === 0) {
  tasks = [
    {
      id: Date.now() - 5,
      title: 'Set up project folder structure and initialize Git',
      priority: 'high',
      completed: false,
      due: null,
      tag: 'dev',
      createdAt: new Date().toISOString()
    },
    {
      id: Date.now() - 4,
      title: 'Design the UI wireframes for the landing page',
      priority: 'medium',
      completed: false,
      due: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      tag: 'design',
      createdAt: new Date().toISOString()
    },
    {
      id: Date.now() - 3,
      title: 'Solve 5 DSA problems on LeetCode',
      priority: 'high',
      completed: true,
      due: null,
      tag: 'dsa',
      createdAt: new Date().toISOString()
    },
    {
      id: Date.now() - 2,
      title: 'Update resume with latest projects',
      priority: 'medium',
      completed: false,
      due: new Date(Date.now() - 86400000).toISOString().split('T')[0],
      tag: null,
      createdAt: new Date().toISOString()
    },
    {
      id: Date.now() - 1,
      title: 'Read about REST API best practices',
      priority: 'low',
      completed: false,
      due: null,
      tag: 'learning',
      createdAt: new Date().toISOString()
    }
  ];
  save();
}

render();
