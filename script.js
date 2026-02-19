let todos = [];
let currentFilter = 'all';
let currentUser = null;

// DOM Elements
const authModal = document.getElementById('authModal');
const usernameInput = document.getElementById('usernameInput');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const userName = document.getElementById('userName');
const todoForm = document.getElementById('todoForm');
const todoInput = document.getElementById('todoInput');
const todoDate = document.getElementById('todoDate');
const todoPriority = document.getElementById('todoPriority');
const todoList = document.getElementById('todoList');
const clearAllBtn = document.getElementById('clearAll');
const themeToggle = document.getElementById('themeToggle');
const notification = document.getElementById('notification');
const loader = document.getElementById('loader');
const currentTime = document.getElementById('currentTime');

// Initialize
const init = () => {
    checkAuth();
    loadTheme();
    updateTime();
    setInterval(updateTime, 1000);
    setupEventListeners();
};

// Authentication
const checkAuth = () => {
    currentUser = localStorage.getItem('todoUser');
    if (currentUser) {
        authModal.classList.add('hidden');
        userName.textContent = currentUser;
        loadTodos();
        renderTodos();
        updateStats();
    } else {
        authModal.classList.remove('hidden');
    }
};

loginBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (username.length < 2) {
        showNotification('Please enter a valid name (min 2 characters)', 'error');
        return;
    }
    showLoader();
    setTimeout(() => {
        currentUser = username;
        localStorage.setItem('todoUser', username);
        hideLoader();
        checkAuth();
        showNotification(`Welcome, ${username}!`, 'success');
    }, 800);
});

logoutBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('todoUser');
        currentUser = null;
        todos = [];
        authModal.classList.remove('hidden');
        showNotification('Logged out successfully', 'success');
    }
});

// Event Listeners
const setupEventListeners = () => {
    todoForm.addEventListener('submit', addTodo);
    clearAllBtn.addEventListener('click', clearAll);
    themeToggle.addEventListener('click', toggleTheme);
    
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => switchTab(item.dataset.tab));
    });
    
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => filterTodos(btn.dataset.filter));
    });
    
    todoList.addEventListener('click', handleTodoAction);
};

// Tab Switching
const switchTab = (tab) => {
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(`${tab}Tab`).classList.add('active');
    
    if (tab === 'analytics') updateAnalytics();
};

// Add Todo
const addTodo = (e) => {
    e.preventDefault();
    const text = todoInput.value.trim();
    
    if (!text || text.length < 3) {
        showNotification('Task must be at least 3 characters', 'error');
        return;
    }
    
    showLoader();
    setTimeout(() => {
        const todo = {
            id: Date.now(),
            text,
            completed: false,
            dueDate: todoDate.value || null,
            priority: todoPriority.value,
            createdAt: new Date().toISOString()
        };
        
        todos.unshift(todo);
        saveTodos();
        renderTodos();
        updateStats();
        hideLoader();
        
        todoInput.value = '';
        todoDate.value = '';
        todoPriority.value = 'medium';
        
        showNotification('Task added successfully!', 'success');
    }, 300);
};

// Handle Todo Actions
const handleTodoAction = (e) => {
    const todoItem = e.target.closest('.todo-item');
    if (!todoItem) return;
    
    const id = parseInt(todoItem.dataset.id);
    
    if (e.target.classList.contains('todo-checkbox')) {
        toggleTodo(id);
    } else if (e.target.closest('.btn-delete')) {
        deleteTodo(id, todoItem);
    } else if (e.target.closest('.btn-edit')) {
        editTodo(id, todoItem);
    }
};

// Toggle Todo
const toggleTodo = (id) => {
    todos = todos.map(todo => 
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    saveTodos();
    renderTodos();
    updateStats();
    showNotification('Task updated', 'success');
};

// Delete Todo
const deleteTodo = (id, element) => {
    element.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => {
        todos = todos.filter(todo => todo.id !== id);
        saveTodos();
        renderTodos();
        updateStats();
        showNotification('Task deleted', 'success');
    }, 300);
};

// Edit Todo
const editTodo = (id, element) => {
    const todo = todos.find(t => t.id === id);
    const textElement = element.querySelector('.todo-text');
    const currentText = todo.text;
    
    const input = document.createElement('input');
    input.type = 'text';
    input.value = currentText;
    input.style.cssText = 'width: 100%; padding: 8px; border: 2px solid var(--primary); border-radius: 8px; background: var(--bg); color: var(--text); font-size: 1rem;';
    
    textElement.replaceWith(input);
    input.focus();
    input.select();
    
    const saveEdit = () => {
        const newText = input.value.trim();
        if (newText && newText !== currentText && newText.length >= 3) {
            todos = todos.map(t => 
                t.id === id ? { ...t, text: newText } : t
            );
            saveTodos();
            showNotification('Task updated', 'success');
        }
        renderTodos();
        updateStats();
    };
    
    input.addEventListener('blur', saveEdit);
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') saveEdit();
    });
};

// Filter Todos
const filterTodos = (filter) => {
    currentFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
    renderTodos();
};

// Render Todos
const renderTodos = () => {
    const filteredTodos = todos.filter(todo => {
        if (currentFilter === 'completed') return todo.completed;
        if (currentFilter === 'pending') return !todo.completed;
        return true;
    });
    
    if (filteredTodos.length === 0) {
        todoList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <p>${currentFilter === 'all' ? 'No tasks yet. Add one to get started!' : `No ${currentFilter} tasks.`}</p>
            </div>
        `;
        return;
    }
    
    todoList.innerHTML = filteredTodos.map(todo => {
        const dateInfo = formatDate(todo.dueDate);
        return `
        <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
            <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''}>
            <div class="todo-content">
                <div class="todo-text">${escapeHtml(todo.text)}</div>
                <div class="todo-meta">
                    <span class="priority-badge priority-${todo.priority}">${todo.priority}</span>
                    ${dateInfo ? `<span class="due-date ${dateInfo.isOverdue ? 'overdue' : ''}"><i class="fas fa-calendar"></i> ${dateInfo.formatted}</span>` : ''}
                </div>
            </div>
            <div class="todo-actions">
                <button class="btn-edit"><i class="fas fa-edit"></i></button>
                <button class="btn-delete"><i class="fas fa-trash"></i></button>
            </div>
        </li>
        `;
    }).join('');
};

// Update Stats
const updateStats = () => {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const pending = total - completed;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    document.querySelectorAll('#totalCount').forEach(el => el.textContent = total);
    document.querySelectorAll('#completedCount').forEach(el => el.textContent = completed);
    document.querySelectorAll('#pendingCount').forEach(el => el.textContent = pending);
    document.querySelectorAll('#progressPercent').forEach(el => el.textContent = `${progress}%`);
};

// Update Analytics
const updateAnalytics = () => {
    const high = todos.filter(t => t.priority === 'high').length;
    const medium = todos.filter(t => t.priority === 'medium').length;
    const low = todos.filter(t => t.priority === 'low').length;
    
    document.getElementById('highCount').textContent = high;
    document.getElementById('mediumCount').textContent = medium;
    document.getElementById('lowCount').textContent = low;
    
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const progress = total > 0 ? (completed / total) * 100 : 0;
    
    const circle = document.getElementById('progressCircle');
    const circumference = 2 * Math.PI * 60;
    const offset = circumference - (progress / 100) * circumference;
    circle.style.strokeDashoffset = offset;
    
    document.getElementById('progressText').textContent = `${Math.round(progress)}%`;
};

// Clear All
const clearAll = () => {
    if (todos.length === 0) {
        showNotification('No tasks to clear', 'error');
        return;
    }
    
    if (confirm('Are you sure you want to delete all tasks?')) {
        showLoader();
        setTimeout(() => {
            todos = [];
            saveTodos();
            renderTodos();
            updateStats();
            hideLoader();
            showNotification('All tasks cleared', 'success');
        }, 500);
    }
};

// Theme Toggle
const toggleTheme = () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    themeToggle.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    showNotification(`${isDark ? 'Dark' : 'Light'} mode enabled`, 'success');
};

const loadTheme = () => {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
};

// Notification
const showNotification = (message, type = 'success') => {
    notification.textContent = message;
    notification.style.borderLeftColor = type === 'success' ? '#44A194' : '#EC8F8D';
    notification.classList.add('show');
    setTimeout(() => notification.classList.remove('show'), 3000);
};

// Loader
const showLoader = () => loader.classList.add('show');
const hideLoader = () => loader.classList.remove('show');

// Update Time
const updateTime = () => {
    if (currentTime) {
        const now = new Date();
        currentTime.textContent = now.toLocaleString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }
};

// Format Date
const formatDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(dateString);
    dueDate.setHours(0, 0, 0, 0);
    
    return {
        formatted: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        isOverdue: dueDate < today
    };
};

// Storage
const saveTodos = () => {
    if (currentUser) {
        localStorage.setItem(`todos_${currentUser}`, JSON.stringify(todos));
    }
};

const loadTodos = () => {
    if (currentUser) {
        const stored = localStorage.getItem(`todos_${currentUser}`);
        todos = stored ? JSON.parse(stored) : [];
    }
};

// Escape HTML
const escapeHtml = (text) => {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
};

// Auto-save (Real-time updates simulation)
setInterval(() => {
    if (currentUser && todos.length > 0) {
        saveTodos();
    }
}, 30000);

// Initialize App
init();
