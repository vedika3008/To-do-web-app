// DOM Elements
const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const tasksList = document.getElementById('tasksList');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearAllBtn = document.getElementById('clearAll');
const sortTasksBtn = document.getElementById('sortTasks');
const themeToggle = document.getElementById('themeToggle');
const confirmModal = document.getElementById('confirmModal');
const confirmCancel = document.getElementById('confirmCancel');
const confirmDelete = document.getElementById('confirmDelete');
const toast = document.getElementById('toast');

// Stats Elements
const totalTasksElement = document.getElementById('totalTasks');
const completedTasksElement = document.getElementById('completedTasks');
const pendingTasksElement = document.getElementById('pendingTasks');
const todayTasksElement = document.getElementById('todayTasks');
const visibleTasksElement = document.getElementById('visibleTasks');
const productivityScoreElement = document.getElementById('productivityScore');
const completionRateElement = document.getElementById('completionRate');
const avgTimeElement = document.getElementById('avgTime');
const currentDateElement = document.getElementById('currentDate');
const currentTimeElement = document.getElementById('currentTime');

// Task Data
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let sortDirection = 'desc';

// Initialize
function init() {
    updateDateTime();
    setInterval(updateDateTime, 60000);
    renderTasks();
    updateStats();
    
    // Set current date in due date picker
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('taskDueDate').min = today;
    document.getElementById('taskDueDate').value = today;
}

// Update Date and Time
function updateDateTime() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDateElement.textContent = now.toLocaleDateString('en-US', options);
    currentTimeElement.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

// Add Task
addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

function addTask() {
    const taskText = taskInput.value.trim();
    const category = document.getElementById('taskCategory').value;
    const dueDate = document.getElementById('taskDueDate').value;
    const priority = document.getElementById('taskPriority').value;
    
    if (!taskText) {
        showToast('Please enter a task description', 'warning');
        return;
    }
    
    const task = {
        id: Date.now(),
        text: taskText,
        category: category,
        dueDate: dueDate,
        priority: priority,
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null
    };
    
    tasks.unshift(task);
    saveTasks();
    renderTasks();
    updateStats();
    
    taskInput.value = '';
    showToast('Task added successfully!', 'success');
    
    // Animation
    const taskItems = document.querySelectorAll('.task-item');
    if (taskItems.length > 0) {
        taskItems[0].style.animation = 'slideIn 0.3s ease';
    }
}

// Render Tasks
function renderTasks() {
    const filteredTasks = getFilteredTasks();
    
    if (filteredTasks.length === 0) {
        tasksList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-tasks"></i>
                <h4>No tasks found</h4>
                <p>${getEmptyStateMessage()}</p>
            </div>
        `;
        visibleTasksElement.textContent = '0';
        return;
    }
    
    // Sort tasks
    const sortedTasks = [...filteredTasks].sort((a, b) => {
        if (sortDirection === 'asc') {
            return new Date(a.createdAt) - new Date(b.createdAt);
        } else {
            return new Date(b.createdAt) - new Date(a.createdAt);
        }
    });
    
    tasksList.innerHTML = '';
    sortedTasks.forEach(task => {
        const taskElement = createTaskElement(task);
        tasksList.appendChild(taskElement);
    });
    
    visibleTasksElement.textContent = filteredTasks.length.toString();
}

function getFilteredTasks() {
    const today = new Date().toISOString().split('T')[0];
    
    switch (currentFilter) {
        case 'completed':
            return tasks.filter(task => task.completed);
        case 'pending':
            return tasks.filter(task => !task.completed);
        case 'high':
            return tasks.filter(task => task.priority === 'high' && !task.completed);
        case 'today':
            return tasks.filter(task => task.dueDate === today);
        default:
            return tasks;
    }
}

function getEmptyStateMessage() {
    switch (currentFilter) {
        case 'completed':
            return 'No completed tasks yet';
        case 'pending':
            return 'All tasks are completed! 🎉';
        case 'high':
            return 'No high priority tasks';
        case 'today':
            return 'No tasks scheduled for today';
        default:
            return 'Add your first task to get started!';
    }
}

// Create Task Element
function createTaskElement(task) {
    const taskElement = document.createElement('div');
    taskElement.className = `task-item ${task.completed ? 'completed' : ''}`;
    taskElement.dataset.id = task.id;
    
    const priorityClass = `task-priority ${task.priority}`;
    const dueDate = new Date(task.dueDate);
    const dueDateStr = dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const isOverdue = !task.completed && dueDate < new Date() && task.dueDate !== new Date().toISOString().split('T')[0];
    
    taskElement.innerHTML = `
        <div class="task-checkbox">
            <div class="checkbox ${task.completed ? 'checked' : ''}"></div>
        </div>
        <div class="task-content">
            <h4>${task.text}</h4>
            <div class="task-meta">
                <span class="task-category">
                    <i class="fas fa-tag"></i>
                    ${task.category.charAt(0).toUpperCase() + task.category.slice(1)}
                </span>
                <span class="${priorityClass}">
                    <i class="fas fa-flag"></i>
                    ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                </span>
                <span class="task-due ${isOverdue ? 'overdue' : ''}">
                    <i class="fas fa-calendar-alt"></i>
                    ${dueDateStr} ${isOverdue ? '⚠️' : ''}
                </span>
            </div>
        </div>
        <div class="task-actions">
            <button class="task-action-btn edit" title="Edit task">
                <i class="fas fa-edit"></i>
            </button>
            <button class="task-action-btn delete" title="Delete task">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    // Add event listeners
    const checkbox = taskElement.querySelector('.checkbox');
    const editBtn = taskElement.querySelector('.edit');
    const deleteBtn = taskElement.querySelector('.delete');
    
    checkbox.addEventListener('click', () => toggleTask(task.id));
    editBtn.addEventListener('click', () => editTask(task.id));
    deleteBtn.addEventListener('click', () => deleteTask(task.id));
    
    return taskElement;
}

// Task Actions
function toggleTask(taskId) {
    const taskIndex = tasks.findIndex(task => task.id === taskId);
    if (taskIndex === -1) return;
    
    tasks[taskIndex].completed = !tasks[taskIndex].completed;
    tasks[taskIndex].completedAt = tasks[taskIndex].completed ? new Date().toISOString() : null;
    
    saveTasks();
    renderTasks();
    updateStats();
    
    showToast(`Task ${tasks[taskIndex].completed ? 'completed' : 'marked as pending'}!`, 'success');
}

function editTask(taskId) {
    const task = tasks.find(task => task.id === taskId);
    if (!task) return;
    
    taskInput.value = task.text;
    document.getElementById('taskCategory').value = task.category;
    document.getElementById('taskDueDate').value = task.dueDate;
    document.getElementById('taskPriority').value = task.priority;
    
    // Remove the old task
    tasks = tasks.filter(t => t.id !== taskId);
    renderTasks();
    updateStats();
    
    showToast('Edit your task below', 'info');
    taskInput.focus();
}

function deleteTask(taskId) {
    tasks = tasks.filter(task => task.id !== taskId);
    saveTasks();
    renderTasks();
    updateStats();
    
    showToast('Task deleted', 'success');
}

// Filter Tasks
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTasks();
    });
});

// Clear All Tasks
clearAllBtn.addEventListener('click', () => {
    if (tasks.length === 0) {
        showToast('No tasks to clear', 'warning');
        return;
    }
    confirmModal.classList.add('show');
});

confirmCancel.addEventListener('click', () => {
    confirmModal.classList.remove('show');
});

confirmDelete.addEventListener('click', () => {
    tasks = [];
    saveTasks();
    renderTasks();
    updateStats();
    confirmModal.classList.remove('show');
    showToast('All tasks cleared', 'success');
});

// Sort Tasks
sortTasksBtn.addEventListener('click', () => {
    sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    sortTasksBtn.innerHTML = sortDirection === 'asc' 
        ? '<i class="fas fa-sort-amount-up"></i> Sort' 
        : '<i class="fas fa-sort-amount-down"></i> Sort';
    renderTasks();
});

// Theme Toggle
themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    themeToggle.innerHTML = newTheme === 'dark' 
        ? '<i class="fas fa-sun"></i>' 
        : '<i class="fas fa-moon"></i>';
    
    localStorage.setItem('theme', newTheme);
    showToast(`Switched to ${newTheme} theme`, 'info');
});

// Load saved theme
const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
themeToggle.innerHTML = savedTheme === 'dark' 
    ? '<i class="fas fa-sun"></i>' 
    : '<i class="fas fa-moon"></i>';

// Update Stats
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    const today = new Date().toISOString().split('T')[0];
    const todayTasks = tasks.filter(task => task.dueDate === today).length;
    
    totalTasksElement.textContent = total;
    completedTasksElement.textContent = completed;
    pendingTasksElement.textContent = pending;
    todayTasksElement.textContent = todayTasks;
    
    // Calculate productivity score
    const productivity = total > 0 ? Math.min(100, Math.round((completed / total) * 100 + 30)) : 85;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 75;
    
    productivityScoreElement.textContent = `${productivity}%`;
    completionRateElement.textContent = `${completionRate}%`;
    
    // Update average time (simulated)
    const avgTime = total > 0 ? Math.floor(Math.random() * 3) + 1 : 2;
    const avgMinutes = Math.floor(Math.random() * 60);
    avgTimeElement.textContent = `${avgTime}h ${avgMinutes}m`;
}

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Toast Notification
function showToast(message, type = 'success') {
    const icon = type === 'success' ? 'fa-check-circle' : 
                 type === 'warning' ? 'fa-exclamation-triangle' : 
                 'fa-info-circle';
    
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas ${icon}"></i>
            <span class="toast-message">${message}</span>
        </div>
    `;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Initialize the app
document.addEventListener('DOMContentLoaded', init);