// Categories
const INCOME_CATEGORIES = ['Gaji', 'Bonus', 'Investasi', 'Freelance', 'Hadiah', 'Lainnya'];
const EXPENSE_CATEGORIES = ['Makanan', 'Transportasi', 'Utilitas', 'Hiburan', 'Kesehatan', 'Belanja', 'Lainnya'];

// Data Management
class FinankyApp {
    constructor() {
        this.transactions = [];
        this.notifications = [];
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.setupEventListeners();
        this.renderPage('dashboard');
        this.updateDashboard();
    }

    // LocalStorage Management
    loadFromStorage() {
        const stored = localStorage.getItem('finankyData');
        if (stored) {
            try {
                const data = JSON.parse(stored);
                this.transactions = data.transactions || [];
                this.notifications = data.notifications || [];
            } catch (e) {
                console.error('Error loading data:', e);
            }
        }
        this.updateNotificationUI();
    }

    saveToStorage() {
        localStorage.setItem('finankyData', JSON.stringify({
            transactions: this.transactions,
            notifications: this.notifications
        }));
    }

    // Transaction Management
    addTransaction(type, category, amount, description, date) {
        const transaction = {
            id: Date.now(),
            type,
            category,
            amount: parseFloat(amount),
            description: description || category,
            date,
            createdAt: new Date().toISOString()
        };

        this.transactions.unshift(transaction);
        this.saveToStorage();

        // Add notification if it's income
        if (type === 'income') {
            this.addNotification(type, category, amount);
        }

        return transaction;
    }

    editTransaction(id, type, category, amount, description, date) {
        const index = this.transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transactions[index] = {
                ...this.transactions[index],
                type,
                category,
                amount: parseFloat(amount),
                description: description || category,
                date
            };
            this.saveToStorage();
            return true;
        }
        return false;
    }

    deleteTransaction(id) {
        this.transactions = this.transactions.filter(t => t.id !== id);
        this.saveToStorage();
    }

    getTransaction(id) {
        return this.transactions.find(t => t.id === id);
    }

    // Notification Management
    addNotification(type, category, amount) {
        const notification = {
            id: Date.now(),
            type,
            category,
            amount,
            timestamp: new Date().toISOString()
        };

        this.notifications.unshift(notification);
        // Keep only last 50 notifications
        if (this.notifications.length > 50) {
            this.notifications = this.notifications.slice(0, 50);
        }

        this.saveToStorage();
        this.updateNotificationUI();
        this.showToastNotification(type, category, amount);
    }

    clearAllNotifications() {
        this.notifications = [];
        this.saveToStorage();
        this.updateNotificationUI();
    }

    updateNotificationUI() {
        const badge = document.getElementById('notifBadge');
        const body = document.getElementById('notifBody');

        if (this.notifications.length === 0) {
            badge.style.display = 'none';
            body.innerHTML = '<p class="text-muted text-center py-3">Tidak ada notifikasi</p>';
        } else {
            badge.textContent = this.notifications.length;
            badge.style.display = 'inline-block';
            body.innerHTML = this.notifications.map(notif => this.createNotificationItem(notif)).join('');
        }
    }

    createNotificationItem(notif) {
        const typeText = notif.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
        const date = new Date(notif.timestamp);
        const timeAgo = this.formatTimeAgo(date);
        const iconClass = notif.type === 'income' ? 'bi-plus-circle' : 'bi-dash-circle';

        return `
            <div class="notification-item notification-item-${notif.type}">
                <div style="display: flex; align-items: center;">
                    <div class="notification-item-icon">
                        <i class="bi ${iconClass}"></i>
                    </div>
                    <div class="notification-item-text">
                        <div class="notification-item-title">${typeText}: ${notif.category}</div>
                        <div class="notification-item-time">${timeAgo}</div>
                    </div>
                    <div style="font-weight: 700; color: ${notif.type === 'income' ? '#1dd1a1' : '#ee5a6f'};">
                        ${notif.type === 'income' ? '+' : '-'}Rp ${this.formatCurrency(notif.amount)}
                    </div>
                </div>
            </div>
        `;
    }

    showToastNotification(type, category, amount) {
        const toast = new bootstrap.Toast(document.getElementById('notificationToast'));
        const toastHeader = document.querySelector('.toast-header');
        const toastBody = document.getElementById('toastBody');

        const typeText = type === 'income' ? 'Pemasukan' : 'Pengeluaran';
        
        if (type === 'income') {
            toastHeader.classList.remove('bg-danger');
            toastHeader.classList.add('bg-success');
        } else {
            toastHeader.classList.remove('bg-success');
            toastHeader.classList.add('bg-danger');
        }

        document.getElementById('toastTitle').textContent = `${typeText} Ditambahkan`;
        toastBody.textContent = `${category} - Rp ${this.formatCurrency(amount)}`;
        
        toast.show();

        // Auto hide after 3 seconds
        setTimeout(() => {
            toast.hide();
        }, 3000);
    }

    // Data Formatting
    formatCurrency(value) {
        return new Intl.NumberFormat('id-ID').format(Math.round(value));
    }

    formatDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('id-ID', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    formatTimeAgo(date) {
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Baru saja';
        if (diffMins < 60) return `${diffMins} menit lalu`;
        if (diffHours < 24) return `${diffHours} jam lalu`;
        if (diffDays < 7) return `${diffDays} hari lalu`;
        
        return this.formatDate(date.toISOString().split('T')[0]);
    }

    // Summary Calculations
    getCurrentMonthTransactions() {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        return this.transactions.filter(t => {
            const date = new Date(t.date);
            return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
        });
    }

    getTotalIncome() {
        return this.getCurrentMonthTransactions()
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
    }

    getTotalExpense() {
        return this.getCurrentMonthTransactions()
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
    }

    getTotalBalance() {
        return this.getTotalIncome() - this.getTotalExpense();
    }

    // Filter & Search
    filterTransactions(type = '', category = '', month = '') {
        let filtered = [...this.transactions];

        if (type) {
            filtered = filtered.filter(t => t.type === type);
        }

        if (category) {
            filtered = filtered.filter(t => t.category === category);
        }

        if (month) {
            filtered = filtered.filter(t => t.date.startsWith(month));
        }

        return filtered;
    }

    // UI Setup
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('[data-page]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.renderPage(e.target.closest('[data-page]').dataset.page);
            });
        });

        // Notification Bell
        document.getElementById('notifBell').addEventListener('click', (e) => {
            e.stopPropagation();
            const dropdown = document.getElementById('notifDropdown');
            dropdown.classList.toggle('show');
        });

        document.addEventListener('click', () => {
            document.getElementById('notifDropdown').classList.remove('show');
        });

        document.getElementById('notifDropdown').addEventListener('click', (e) => {
            e.stopPropagation();
        });

        // Clear notifications
        document.getElementById('clearNotif').addEventListener('click', () => {
            this.clearAllNotifications();
        });

        // Transaction Modal
        const modal = document.getElementById('addTransactionModal');
        modal.addEventListener('show.bs.modal', (e) => {
            const btn = e.relatedTarget;
            const type = btn.dataset.type || 'income';
            document.getElementById('transactionType').value = type;
            this.updateCategorySelect(type);
            this.resetForm();

            const title = type === 'income' ? 'Tambah Pemasukan' : 'Tambah Pengeluaran';
            document.getElementById('modalTitle').textContent = title;
        });

        // Save Transaction
        document.getElementById('saveTransactionBtn').addEventListener('click', () => {
            this.saveTransaction();
        });

        // Filters
        document.getElementById('filterType').addEventListener('change', () => this.renderTransactions());
        document.getElementById('filterCategory').addEventListener('change', () => this.renderTransactions());
        document.getElementById('filterMonth').addEventListener('change', () => this.renderTransactions());

        document.getElementById('clearFilter').addEventListener('click', () => {
            document.getElementById('filterType').value = '';
            document.getElementById('filterCategory').value = '';
            document.getElementById('filterMonth').value = '';
            this.renderTransactions();
        });
    }

    updateCategorySelect(type) {
        const select = document.getElementById('category');
        const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        
        select.innerHTML = '<option value="">Pilih Kategori</option>' +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    }

    resetForm() {
        document.getElementById('transactionForm').reset();
        document.getElementById('transactionId').value = '';
        document.getElementById('date').valueAsDate = new Date();
    }

    saveTransaction() {
        const id = document.getElementById('transactionId').value;
        const type = document.getElementById('transactionType').value;
        const amount = document.getElementById('amount').value;
        const category = document.getElementById('category').value;
        const description = document.getElementById('description').value;
        const date = document.getElementById('date').value;

        if (!amount || !category || !date) {
            alert('Harap isi semua field yang diperlukan');
            return;
        }

        if (id) {
            this.editTransaction(id, type, category, amount, description, date);
            alert('Transaksi berhasil diperbarui');
        } else {
            this.addTransaction(type, category, amount, description, date);
            alert('Transaksi berhasil ditambahkan');
        }

        bootstrap.Modal.getInstance(document.getElementById('addTransactionModal')).hide();
        this.updateDashboard();
        this.renderTransactions();
    }

    editTransactionUI(id) {
        const transaction = this.getTransaction(id);
        if (!transaction) return;

        document.getElementById('transactionId').value = id;
        document.getElementById('transactionType').value = transaction.type;
        document.getElementById('amount').value = transaction.amount;
        document.getElementById('description').value = transaction.description;
        document.getElementById('date').value = transaction.date;

        this.updateCategorySelect(transaction.type);
        document.getElementById('category').value = transaction.category;

        const modal = new bootstrap.Modal(document.getElementById('addTransactionModal'));
        const typeText = transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
        document.getElementById('modalTitle').textContent = `Edit ${typeText}`;
        modal.show();
    }

    deleteTransactionUI(id) {
        if (confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
            this.deleteTransaction(id);
            this.updateDashboard();
            this.renderTransactions();
        }
    }

    // Render Pages
    renderPage(pageName) {
        document.querySelectorAll('.page-content').forEach(page => {
            page.style.display = 'none';
        });

        document.querySelectorAll('[data-page]').forEach(btn => {
            btn.classList.remove('active');
        });

        document.getElementById(`${pageName}Page`).style.display = 'block';
        document.querySelector(`[data-page="${pageName}"]`).classList.add('active');

        if (pageName === 'transactions') {
            this.renderTransactionsPage();
        } else if (pageName === 'statistics') {
            this.renderStatisticsPage();
        }
    }

    updateDashboard() {
        const income = this.getTotalIncome();
        const expense = this.getTotalExpense();
        const balance = this.getTotalBalance();

        document.getElementById('totalSaldo').textContent = this.formatCurrency(balance);
        document.getElementById('totalIncome').textContent = this.formatCurrency(income);
        document.getElementById('totalExpense').textContent = this.formatCurrency(expense);

        this.renderRecentTransactions();
        this.renderCashFlowChart();
    }

    renderRecentTransactions() {
        const container = document.getElementById('recentTransactions');
        const recent = this.transactions.slice(0, 5);

        if (recent.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-4">Belum ada transaksi</p>';
            return;
        }

        container.innerHTML = recent.map(t => `
            <div class="transaction-item">
                <div class="transaction-icon ${t.type}">
                    <i class="bi ${t.type === 'income' ? 'bi-arrow-down-left' : 'bi-arrow-up-right'}"></i>
                </div>
                <div class="transaction-info">
                    <div class="transaction-title">${t.description}</div>
                    <div class="transaction-category">${this.formatDate(t.date)}</div>
                </div>
                <div class="transaction-amount ${t.type}">
                    ${t.type === 'income' ? '+' : '-'}Rp ${this.formatCurrency(t.amount)}
                </div>
            </div>
        `).join('');
    }

    renderTransactionsPage() {
        // Update filter categories
        const allCategories = [...new Set(this.transactions.map(t => t.category))];
        const categorySelect = document.getElementById('filterCategory');
        const currentValue = categorySelect.value;
        
        categorySelect.innerHTML = '<option value="">Semua Kategori</option>' +
            allCategories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
        
        categorySelect.value = currentValue;

        // Set current month in filter
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        document.getElementById('filterMonth').value = `${year}-${month}`;

        this.renderTransactions();
    }

    renderTransactions() {
        const type = document.getElementById('filterType').value;
        const category = document.getElementById('filterCategory').value;
        const month = document.getElementById('filterMonth').value;

        const filtered = this.filterTransactions(type, category, month);
        const container = document.getElementById('transactionsList');

        if (filtered.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-4">Tidak ada transaksi</p>';
            return;
        }

        container.innerHTML = filtered.map(t => `
            <div class="transaction-item">
                <div class="transaction-icon ${t.type}">
                    <i class="bi ${t.type === 'income' ? 'bi-arrow-down-left' : 'bi-arrow-up-right'}"></i>
                </div>
                <div class="transaction-info">
                    <div class="transaction-title">${t.description}</div>
                    <div class="transaction-category">${t.category} • ${this.formatDate(t.date)}</div>
                </div>
                <div class="transaction-amount ${t.type}">
                    ${t.type === 'income' ? '+' : '-'}Rp ${this.formatCurrency(t.amount)}
                </div>
                <div class="transaction-actions">
                    <button class="btn btn-sm btn-outline-primary" onclick="app.editTransactionUI(${t.id})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="app.deleteTransactionUI(${t.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderStatisticsPage() {
        this.renderIncomeChart();
        this.renderExpenseChart();
        this.renderTrendChart();
    }

    // Charts
    renderCashFlowChart() {
        const ctx = document.getElementById('cashFlowChart');
        if (!ctx) return;

        const income = this.getTotalIncome();
        const expense = this.getTotalExpense();

        if (window.cashFlowChart instanceof Chart) {
            window.cashFlowChart.destroy();
        }

        window.cashFlowChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Pemasukan', 'Pengeluaran'],
                datasets: [{
                    label: 'Jumlah',
                    data: [income, expense],
                    backgroundColor: ['#1dd1a1', '#ee5a6f'],
                    borderRadius: 8,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => 'Rp ' + this.formatCurrency(value)
                        }
                    }
                }
            }
        });
    }

    renderIncomeChart() {
        const ctx = document.getElementById('incomeChart');
        if (!ctx) return;

        const incomeByCategory = {};
        this.transactions
            .filter(t => t.type === 'income')
            .forEach(t => {
                incomeByCategory[t.category] = (incomeByCategory[t.category] || 0) + t.amount;
            });

        if (window.incomeChart instanceof Chart) {
            window.incomeChart.destroy();
        }

        const labels = Object.keys(incomeByCategory);
        const data = Object.values(incomeByCategory);

        window.incomeChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [
                        '#1dd1a1', '#00d2d3', '#48dbfb', '#0abde3', '#06c754', '#fcb045'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { position: 'bottom' }
                }
            }
        });
    }

    renderExpenseChart() {
        const ctx = document.getElementById('expenseChart');
        if (!ctx) return;

        const expenseByCategory = {};
        this.transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
            });

        if (window.expenseChart instanceof Chart) {
            window.expenseChart.destroy();
        }

        const labels = Object.keys(expenseByCategory);
        const data = Object.values(expenseByCategory);

        window.expenseChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [
                        '#ee5a6f', '#ff6348', '#ff5e78', '#ff7979', '#ffa502', '#ffd93d'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { position: 'bottom' }
                }
            }
        });
    }

    renderTrendChart() {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;

        // Get last 6 months
        const monthlyData = {};
        const today = new Date();

        for (let i = 5; i >= 0; i--) {
            const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const key = date.toLocaleDateString('id-ID', { year: 'numeric', month: 'short' });
            monthlyData[key] = { income: 0, expense: 0 };
        }

        // Aggregate data
        this.transactions.forEach(t => {
            const date = new Date(t.date);
            const key = date.toLocaleDateString('id-ID', { year: 'numeric', month: 'short' });
            
            if (monthlyData[key]) {
                if (t.type === 'income') {
                    monthlyData[key].income += t.amount;
                } else {
                    monthlyData[key].expense += t.amount;
                }
            }
        });

        if (window.trendChart instanceof Chart) {
            window.trendChart.destroy();
        }

        window.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: Object.keys(monthlyData),
                datasets: [
                    {
                        label: 'Pemasukan',
                        data: Object.values(monthlyData).map(m => m.income),
                        borderColor: '#1dd1a1',
                        backgroundColor: 'rgba(29, 209, 161, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Pengeluaran',
                        data: Object.values(monthlyData).map(m => m.expense),
                        borderColor: '#ee5a6f',
                        backgroundColor: 'rgba(238, 90, 111, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: true }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => 'Rp ' + this.formatCurrency(value)
                        }
                    }
                }
            }
        });
    }
}

// Initialize App
const app = new FinankyApp();
