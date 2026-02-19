let tasks = JSON.parse(localStorage.getItem('kanbanTasks')) || [];
let editingTaskId = null;
let confirmCallback = null;

const modal = document.getElementById('taskModal');
const confirmModal = document.getElementById('confirmModal');
const addTaskBtn = document.getElementById('addTaskBtn');
const themeToggle = document.getElementById('themeToggle');
const clearAllBtn = document.getElementById('clearAllBtn');
const searchInput = document.getElementById('searchInput');
const priorityFilter = document.getElementById('priorityFilter');
const dateFilter = document.getElementById('dateFilter');
const taskForm = document.getElementById('taskForm');
const addSubtaskBtn = document.getElementById('addSubtaskBtn');

addTaskBtn.addEventListener('click', () => openModal());
themeToggle.addEventListener('click', toggleTheme);
clearAllBtn.addEventListener('click', () => showConfirm('Are you sure you want to clear all tasks?', clearAllTasks));
document.querySelectorAll('.close').forEach(btn => btn.addEventListener('click', closeModal));
document.querySelectorAll('.btn-cancel').forEach(btn => btn.addEventListener('click', closeModal));
document.getElementById('confirmYes').addEventListener('click', () => {
    if (confirmCallback) confirmCallback();
    closeModal();
});
document.getElementById('confirmNo').addEventListener('click', closeModal);
window.addEventListener('click', (e) => {
    if (e.target === modal || e.target === confirmModal) closeModal();
});
taskForm.addEventListener('submit', handleSubmit);
addSubtaskBtn.addEventListener('click', addSubtaskInput);
searchInput.addEventListener('input', applyFilters);
priorityFilter.addEventListener('change', applyFilters);
dateFilter.addEventListener('change', applyFilters);

function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('darkMode', isDark);
}

if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
    themeToggle.textContent = '☀️';
}

function openModal(task = null) {
    modal.classList.add('show');
    document.getElementById('subtasksContainer').innerHTML = '';
    
    if (task) {
        editingTaskId = task.id;
        document.getElementById('modalTitle').textContent = 'Edit Task';
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description || '';
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskDueDate').value = task.dueDate || '';
        
        if (task.subtasks && task.subtasks.length > 0) {
            task.subtasks.forEach(subtask => addSubtaskInput(subtask));
        }
    } else {
        editingTaskId = null;
        document.getElementById('modalTitle').textContent = 'Create New Task';
        taskForm.reset();
    }
}

function closeModal() {
    modal.classList.remove('show');
    confirmModal.classList.remove('show');
    taskForm.reset();
    editingTaskId = null;
    confirmCallback = null;
}

function addSubtaskInput(subtask = null) {
    const container = document.getElementById('subtasksContainer');
    const div = document.createElement('div');
    div.className = 'subtask-item';
    div.innerHTML = `
        <input type="text" placeholder="Subtask description" value="${subtask ? subtask.text : ''}" ${subtask ? (subtask.completed ? 'data-completed="true"' : '') : ''}>
        <button type="button" class="btn-remove-subtask" onclick="this.parentElement.remove()">✕</button>
    `;
    container.appendChild(div);
}

function handleSubmit(e) {
    e.preventDefault();
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const priority = document.getElementById('taskPriority').value;
    const dueDate = document.getElementById('taskDueDate').value;
    
    const subtaskInputs = document.querySelectorAll('.subtask-item input');
    const subtasks = Array.from(subtaskInputs)
        .map(input => ({
            text: input.value.trim(),
            completed: input.dataset.completed === 'true'
        }))
        .filter(st => st.text);

    if (editingTaskId) {
        const task = tasks.find(t => t.id === editingTaskId);
        task.title = title;
        task.description = description;
        task.priority = priority;
        task.dueDate = dueDate;
        task.subtasks = subtasks;
    } else {
        tasks.push({
            id: Date.now(),
            title,
            description,
            priority,
            dueDate,
            subtasks,
            status: 'todo'
        });
    }

    saveTasks();
    renderTasks();
    closeModal();
}

function deleteTask(id) {
    showConfirm('Are you sure you want to delete this task?', () => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
    });
}

function clearAllTasks() {
    tasks = [];
    saveTasks();
    renderTasks();
}

function saveTasks() {
    localStorage.setItem('kanbanTasks', JSON.stringify(tasks));
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const taskDate = new Date(date);
    taskDate.setHours(0, 0, 0, 0);
    
    const diffTime = taskDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `<span class="overdue">⚠️ Overdue</span>`;
    if (diffDays === 0) return '📅 Today';
    if (diffDays === 1) return '📅 Tomorrow';
    return `📅 ${date.toLocaleDateString()}`;
}

function isOverdue(dateStr) {
    if (!dateStr) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const taskDate = new Date(dateStr);
    taskDate.setHours(0, 0, 0, 0);
    return taskDate < today;
}

function isThisWeek(dateStr) {
    if (!dateStr) return false;
    const today = new Date();
    const taskDate = new Date(dateStr);
    const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    return taskDate >= today && taskDate <= weekFromNow;
}

function applyFilters() {
    const searchTerm = searchInput.value.toLowerCase();
    const priority = priorityFilter.value;
    const dateRange = dateFilter.value;
    
    const filtered = tasks.filter(task => {
        const matchesSearch = task.title.toLowerCase().includes(searchTerm) || 
                            (task.description && task.description.toLowerCase().includes(searchTerm));
        const matchesPriority = priority === 'all' || task.priority === priority;
        
        let matchesDate = true;
        if (dateRange === 'today') {
            matchesDate = task.dueDate === new Date().toISOString().split('T')[0];
        } else if (dateRange === 'week') {
            matchesDate = isThisWeek(task.dueDate);
        } else if (dateRange === 'overdue') {
            matchesDate = isOverdue(task.dueDate);
        }
        
        return matchesSearch && matchesPriority && matchesDate;
    });
    
    renderTasks(filtered);
}

function renderTasks(filteredTasks = tasks) {
    ['todo', 'progress', 'testing', 'done'].forEach(status => {
        const container = document.getElementById(`${status}-tasks`);
        const statusTasks = filteredTasks.filter(t => t.status === status);
        
        container.innerHTML = statusTasks.map(task => {
            const subtasksHtml = task.subtasks && task.subtasks.length > 0 ? `
                <div class="subtasks-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${(task.subtasks.filter(st => st.completed).length / task.subtasks.length * 100)}%"></div>
                    </div>
                    <div class="progress-text">${task.subtasks.filter(st => st.completed).length}/${task.subtasks.length} subtasks completed</div>
                </div>
            ` : '';
            
            return `
                <div class="task-card" draggable="true" data-id="${task.id}">
                    <div class="task-header">
                        <div class="task-title">${task.title}</div>
                        <div class="task-actions">
                            <button class="btn-icon btn-edit" onclick="editTask(${task.id})">✏️</button>
                            <button class="btn-icon btn-delete" onclick="deleteTask(${task.id})">🗑️</button>
                        </div>
                    </div>
                    ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
                    ${subtasksHtml}
                    <div class="task-meta">
                        <span class="priority-tag priority-${task.priority}">${task.priority}</span>
                        ${task.dueDate ? `<div class="due-date ${isOverdue(task.dueDate) ? 'overdue' : ''}">${formatDate(task.dueDate)}</div>` : ''}
                    </div>
                </div>
            `;
        }).join('');
        
        document.getElementById(`${status}-counter`).textContent = tasks.filter(t => t.status === status).length;
    });

    initDragAndDrop();
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    openModal(task);
}

function showConfirm(message, callback) {
    document.getElementById('confirmMessage').textContent = message;
    confirmCallback = callback;
    confirmModal.classList.add('show');
}

function initDragAndDrop() {
    const taskCards = document.querySelectorAll('.task-card');
    const taskContainers = document.querySelectorAll('.tasks');

    taskCards.forEach(card => {
        card.addEventListener('dragstart', () => {
            card.classList.add('dragging');
        });

        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
        });
    });

    taskContainers.forEach(container => {
        container.addEventListener('dragover', (e) => {
            e.preventDefault();
            container.classList.add('drag-over');
        });

        container.addEventListener('dragleave', () => {
            container.classList.remove('drag-over');
        });

        container.addEventListener('drop', (e) => {
            e.preventDefault();
            container.classList.remove('drag-over');
            
            const draggingCard = document.querySelector('.dragging');
            if (draggingCard) {
                const taskId = parseInt(draggingCard.dataset.id);
                const newStatus = container.parentElement.dataset.status;
                
                const task = tasks.find(t => t.id === taskId);
                task.status = newStatus;
                
                saveTasks();
                renderTasks();
            }
        });
    });
}

renderTasks();
