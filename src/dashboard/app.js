// Main Application Logic
let salesChart, topProductsChart;

// Check authentication before initializing
function checkAuth() {
    const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
    if (!token) {
        window.location.href = '/dashboard/login.html';
        return false;
    }
    return true;
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    if (!checkAuth()) return;
    
    initializeNavigation();
    loadDashboard();
    initializeModals();
    initializeLogout();
});

// Logout functionality
function initializeLogout() {
    // Add logout functionality to user menu
    const userMenu = document.querySelector('.user-menu');
    if (userMenu) {
        userMenu.addEventListener('click', () => {
            showLogoutMenu();
        });
    }
}

function showLogoutMenu() {
    // Remove existing menu if any
    const existingMenu = document.querySelector('.logout-menu');
    if (existingMenu) {
        existingMenu.remove();
        return;
    }
    
    const menu = document.createElement('div');
    menu.className = 'logout-menu';
    menu.innerHTML = `
        <div class="logout-menu-item" onclick="logout()">
            <i class="fas fa-sign-out-alt"></i> Logout
        </div>
    `;
    
    const userMenu = document.querySelector('.user-menu');
    userMenu.style.position = 'relative';
    userMenu.appendChild(menu);
    
    // Remove menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function removeMenu(e) {
            if (!userMenu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', removeMenu);
            }
        });
    }, 100);
}

function logout() {
    // Clear authentication
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('user_data');
    
    // Redirect to login
    window.location.href = '/dashboard/login.html';
}

// Navigation
function initializeNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const menuToggle = document.getElementById('menuToggle');
    
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            navigateToPage(page);
        });
    });

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            document.querySelector('.sidebar').classList.toggle('active');
        });
    }
}

function navigateToPage(pageName) {
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.page === pageName) {
            item.classList.add('active');
        }
    });

    // Update page title
    const titles = {
        dashboard: 'Dashboard',
        sales: 'Sales Management',
        payments: 'Payments',
        products: 'Products',
        inventory: 'Inventory',
        purchases: 'Purchase Orders',
        suppliers: 'Suppliers',
        customers: 'Customers',
        employees: 'Employees',
        branches: 'Branches',
        reports: 'Reports',
        layout: 'POS Layouts'
    };
    document.getElementById('pageTitle').textContent = titles[pageName] || 'Dashboard';

    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // Show selected page
    const targetPage = document.getElementById(`${pageName}-page`);
    if (targetPage) {
        targetPage.classList.add('active');
        
        // Load page content
        if (pageName === 'dashboard') {
            loadDashboard();
        } else if (pageName === 'sales') {
            loadSalesPage();
        } else if (pageName === 'payments') {
            loadPaymentsPage();
        } else if (pageName === 'products') {
            loadProductsPage();
        } else if (pageName === 'inventory') {
            loadInventoryPage();
        } else if (pageName === 'purchases') {
            loadPurchasesPage();
        } else if (pageName === 'suppliers') {
            loadSuppliersPage();
        } else if (pageName === 'customers') {
            loadCustomersPage();
        } else if (pageName === 'employees') {
            loadEmployeesPage();
        } else if (pageName === 'branches') {
            loadBranchesPage();
        } else if (pageName === 'reports') {
            loadReportsPage();
        } else if (pageName === 'layout') {
            loadLayoutPage();
        }
    }
}

// Dashboard
async function loadDashboard() {
    try {
        // Load financial summary
        const financial = await api.getFinancialSummary({
            start_date: getFirstDayOfMonth(),
            end_date: getToday()
        });

        if (financial.success && financial.data) {
            document.getElementById('totalRevenue').textContent = 
                formatCurrency(financial.data.revenue?.total_sales || 0);
            document.getElementById('totalOrders').textContent = 
                financial.data.revenue?.sales_count || 0;
        }

        // Load sales summary
        const sales = await api.getSalesSummary({
            start_date: getFirstDayOfMonth(),
            end_date: getToday()
        });

        if (sales.success && sales.data) {
            updateSalesChart(sales.data.daily_breakdown || []);
        }

        // Load products count
        const products = await api.getProducts();
        if (products.success && products.data) {
            document.getElementById('totalProducts').textContent = products.data.length || 0;
        }

        // Load low stock
        const lowStock = await api.getLowStock({ threshold: 10 });
        if (lowStock.success && lowStock.data) {
            document.getElementById('lowStockItems').textContent = 
                lowStock.data.total_items || 0;
            updateLowStockTable(lowStock.data.low_stock_items || []);
        }

        // Load recent sales
        const recentSales = await api.getSalesOrders({});
        if (recentSales.success && recentSales.data) {
            updateRecentSalesTable(recentSales.data.slice(0, 10));
        }

        // Load top products
        try {
            const topProducts = await api.getTopProducts({ limit: 5 });
            if (topProducts.success && topProducts.data) {
                updateTopProductsChart(topProducts.data.top_products || []);
            }
        } catch (error) {
            console.warn('Could not load top products:', error);
            // Continue without top products chart
        }

    } catch (error) {
        console.error('Error loading dashboard:', error);
        showError('Failed to load dashboard data');
    }
}

function updateSalesChart(data) {
    const ctx = document.getElementById('salesChart');
    if (!ctx) return;

    if (salesChart) {
        salesChart.destroy();
    }

    const labels = data.map(item => formatDate(item.sale_date));
    const revenues = data.map(item => parseFloat(item.daily_revenue || 0));

    salesChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Daily Revenue',
                data: revenues,
                borderColor: '#4f46e5',
                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toFixed(0);
                        }
                    }
                }
            }
        }
    });
}

function updateTopProductsChart(data) {
    const ctx = document.getElementById('topProductsChart');
    if (!ctx) return;

    if (topProductsChart) {
        topProductsChart.destroy();
    }

    const labels = data.map(item => item.ItemName || item.SKU || 'Product');
    const revenues = data.map(item => parseFloat(item.total_revenue || 0));

    topProductsChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue',
                data: revenues,
                backgroundColor: '#10b981',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toFixed(0);
                        }
                    }
                }
            }
        }
    });
}

function updateRecentSalesTable(orders) {
    const tbody = document.getElementById('recentSalesBody');
    if (!tbody) return;

    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading">No recent sales</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(order => `
        <tr>
            <td>${order.SalesOrderID.substring(0, 8)}...</td>
            <td>${order.CustomerFirstName || ''} ${order.CustomerLastName || ''}</td>
            <td>${formatCurrency(order.TotalAmount || 0)}</td>
            <td>${formatDate(order.OrderDate)}</td>
            <td><span class="badge badge-success">Completed</span></td>
        </tr>
    `).join('');
}

function updateLowStockTable(items) {
    const tbody = document.getElementById('lowStockBody');
    if (!tbody) return;

    if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="loading">No low stock items</td></tr>';
        return;
    }

    tbody.innerHTML = items.slice(0, 10).map(item => {
        const status = item.Quantity === 0 ? 'danger' : 'warning';
        const statusText = item.Quantity === 0 ? 'Out of Stock' : 'Low Stock';
        return `
            <tr>
                <td>${item.ItemName || item.SKU || 'Product'}</td>
                <td>${item.BranchName || 'N/A'}</td>
                <td>${item.Quantity}</td>
                <td><span class="badge badge-${status}">${statusText}</span></td>
            </tr>
        `;
    }).join('');
}

// Page loaders
async function loadSalesPage() {
    const page = document.getElementById('sales-page');
    
    // Load sales page script if not already loaded
    if (typeof loadSalesPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/sales.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadSalesPageContent === 'function') {
        await loadSalesPageContent();
    }
}

async function loadProductsPage() {
    const page = document.getElementById('products-page');
    
    // Load products page script if not already loaded
    if (typeof loadProductsPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/products.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadProductsPageContent === 'function') {
        await loadProductsPageContent();
    }
}

async function loadInventoryPage() {
    const page = document.getElementById('inventory-page');
    
    // Load inventory page script if not already loaded
    if (typeof loadInventoryPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/inventory.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadInventoryPageContent === 'function') {
        await loadInventoryPageContent();
    }
}

async function loadPurchasesPage() {
    const page = document.getElementById('purchases-page');
    page.innerHTML = '<div class="spinner"></div>';
    
    // Dynamically load purchases.js if not already loaded
    if (typeof loadPurchasesPageContent !== 'function') {
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'pages/purchases.js';
            script.onload = () => {
                if (typeof loadPurchasesPageContent === 'function') {
                    loadPurchasesPageContent().then(resolve);
                } else {
                    resolve();
                }
            };
            script.onerror = () => {
                page.innerHTML = '<h2>Purchase Orders</h2><p>Error loading purchases page</p>';
                resolve();
            };
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadPurchasesPageContent === 'function') {
        await loadPurchasesPageContent();
    }
}

async function loadSuppliersPage() {
    const page = document.getElementById('suppliers-page');
    
    // Load suppliers page script if not already loaded
    if (typeof loadSuppliersPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/suppliers.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadSuppliersPageContent === 'function') {
        await loadSuppliersPageContent();
    }
}

async function loadCustomersPage() {
    const page = document.getElementById('customers-page');
    
    // Load customers page script if not already loaded
    if (typeof loadCustomersPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/customers.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadCustomersPageContent === 'function') {
        await loadCustomersPageContent();
    }
}

async function loadEmployeesPage() {
    const page = document.getElementById('employees-page');
    page.innerHTML = '<div class="spinner"></div>';
    
    // Load employees page script if not already loaded
    if (typeof loadEmployeesPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/employees.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadEmployeesPageContent === 'function') {
        await loadEmployeesPageContent();
    }
}

async function loadBranchesPage() {
    const page = document.getElementById('branches-page');
    
    // Load branches page script if not already loaded
    if (typeof loadBranchesPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/branches.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadBranchesPageContent === 'function') {
        await loadBranchesPageContent();
    }
}

async function loadReportsPage() {
    const page = document.getElementById('reports-page');
    
    // Load reports page script if not already loaded
    if (typeof loadReportsPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/reports.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadReportsPageContent === 'function') {
        await loadReportsPageContent();
    }
}

async function loadPaymentsPage() {
    const page = document.getElementById('payments-page');
    
    // Load payments page script if not already loaded
    if (typeof loadPaymentsPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/payments.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadPaymentsPageContent === 'function') {
        await loadPaymentsPageContent();
    }
}

async function loadLayoutPage() {
    const page = document.getElementById('layout-page');
    
    // Load layout page script if not already loaded
    if (typeof loadLayoutPageContent !== 'function') {
        const script = document.createElement('script');
        script.src = 'pages/layout.js';
        await new Promise((resolve) => {
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }
    
    if (typeof loadLayoutPageContent === 'function') {
        await loadLayoutPageContent();
    }
}


// Modal handling
function initializeModals() {
    const modal = document.getElementById('modal');
    const closeBtn = document.querySelector('.close');
    
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
}

function showModal(content) {
    const modal = document.getElementById('modal');
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = content;
    modal.classList.add('active');
}

// Global function to close modal
window.closeModal = function() {
    const modal = document.getElementById('modal');
    if (modal) modal.classList.remove('active');
}

// Utility functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function getToday() {
    return new Date().toISOString().split('T')[0];
}

function getFirstDayOfMonth() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
}

function showError(message) {
    // Simple error notification
    console.error(message);
    // TODO: Implement toast notifications
}

function showSuccess(message) {
    // Simple success notification
    console.log(message);
    // TODO: Implement toast notifications
}

