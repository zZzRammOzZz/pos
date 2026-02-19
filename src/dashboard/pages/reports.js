// Reports Management Page
let reportsPageInitialized = false;
let currentReportType = 'sales-summary';
let reportCharts = {};

window.loadReportsPageContent = async function() {
    const page = document.getElementById('reports-page');
    if (!page) {
        console.error('Reports page element not found');
        return;
    }
    
    // Check if page HTML exists, if not, initialize it
    const existingContent = document.getElementById('reportsContent');
    if (!reportsPageInitialized || !existingContent) {
        page.innerHTML = `
            <div class="page-header">
                <h2>Reports & Analytics</h2>
            </div>

            <div class="reports-container" id="reportsContent">
                <!-- Report Type Selector -->
                <div class="report-tabs">
                    <button class="report-tab active" data-report="sales-summary">
                        <i class="fas fa-chart-line"></i> Sales Summary
                    </button>
                    <button class="report-tab" data-report="sales-by-branch">
                        <i class="fas fa-building"></i> Sales by Branch
                    </button>
                    <button class="report-tab" data-report="sales-by-employee">
                        <i class="fas fa-user-tie"></i> Sales by Employee
                    </button>
                    <button class="report-tab" data-report="sales-by-product">
                        <i class="fas fa-box"></i> Sales by Product
                    </button>
                    <button class="report-tab" data-report="inventory-summary">
                        <i class="fas fa-warehouse"></i> Inventory Summary
                    </button>
                    <button class="report-tab" data-report="inventory-low-stock">
                        <i class="fas fa-exclamation-triangle"></i> Low Stock
                    </button>
                    <button class="report-tab" data-report="purchase-summary">
                        <i class="fas fa-shopping-bag"></i> Purchase Summary
                    </button>
                    <button class="report-tab" data-report="financial-summary">
                        <i class="fas fa-dollar-sign"></i> Financial Summary
                    </button>
                    <button class="report-tab" data-report="top-customers">
                        <i class="fas fa-users"></i> Top Customers
                    </button>
                </div>

                <!-- Filters -->
                <div class="filters-bar">
                    <div class="filter-group">
                        <label>Date Range:</label>
                        <input type="date" id="reportStartDate" class="filter-input" value="${new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]}">
                        <span>to</span>
                        <input type="date" id="reportEndDate" class="filter-input" value="${new Date().toISOString().split('T')[0]}">
                    </div>
                    <div class="filter-group" id="branchFilterGroup" style="display: none;">
                        <label>Branch:</label>
                        <select id="reportBranchFilter" class="filter-input">
                            <option value="">All Branches</option>
                        </select>
                    </div>
                    <div class="filter-group" id="employeeFilterGroup" style="display: none;">
                        <label>Employee:</label>
                        <select id="reportEmployeeFilter" class="filter-input">
                            <option value="">All Employees</option>
                        </select>
                    </div>
                    <div class="filter-group" id="supplierFilterGroup" style="display: none;">
                        <label>Supplier:</label>
                        <select id="reportSupplierFilter" class="filter-input">
                            <option value="">All Suppliers</option>
                        </select>
                    </div>
                    <div class="filter-group" id="thresholdFilterGroup" style="display: none;">
                        <label>Low Stock Threshold:</label>
                        <input type="number" id="reportThreshold" class="filter-input" value="10" min="1">
                    </div>
                    <div class="filter-group" id="limitFilterGroup" style="display: none;">
                        <label>Limit:</label>
                        <input type="number" id="reportLimit" class="filter-input" value="10" min="1" max="100">
                    </div>
                    <button class="btn btn-primary" onclick="generateReport()">
                        <i class="fas fa-sync"></i> Generate Report
                    </button>
                    <button class="btn btn-secondary" onclick="exportReport()">
                        <i class="fas fa-download"></i> Export
                    </button>
                </div>

                <!-- Report Content Area -->
                <div id="reportContent" class="report-content">
                    <div class="loading-placeholder">
                        <i class="fas fa-chart-bar"></i>
                        <p>Select a report type and click "Generate Report" to view data</p>
                    </div>
                </div>
            </div>
        `;
        reportsPageInitialized = true;
        
        // Initialize report tabs
        initializeReportTabs();
        
        // Load filter options
        await loadReportFilters();
    }
}

function initializeReportTabs() {
    const tabs = document.querySelectorAll('.report-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            // Remove active class from all tabs
            tabs.forEach(t => t.classList.remove('active'));
            // Add active class to clicked tab
            this.classList.add('active');
            currentReportType = this.getAttribute('data-report');
            
            // Show/hide relevant filters
            updateFilterVisibility();
        });
    });
}

function updateFilterVisibility() {
    // Hide all filter groups first
    document.getElementById('branchFilterGroup').style.display = 'none';
    document.getElementById('employeeFilterGroup').style.display = 'none';
    document.getElementById('supplierFilterGroup').style.display = 'none';
    document.getElementById('thresholdFilterGroup').style.display = 'none';
    document.getElementById('limitFilterGroup').style.display = 'none';
    
    // Show relevant filters based on report type
    switch(currentReportType) {
        case 'sales-summary':
        case 'sales-by-product':
        case 'top-customers':
        case 'financial-summary':
            document.getElementById('branchFilterGroup').style.display = 'flex';
            break;
        case 'sales-by-branch':
        case 'inventory-summary':
        case 'inventory-low-stock':
            document.getElementById('branchFilterGroup').style.display = 'flex';
            break;
        case 'sales-by-employee':
            document.getElementById('branchFilterGroup').style.display = 'flex';
            document.getElementById('employeeFilterGroup').style.display = 'flex';
            break;
        case 'purchase-summary':
            document.getElementById('supplierFilterGroup').style.display = 'flex';
            break;
        case 'inventory-low-stock':
            document.getElementById('thresholdFilterGroup').style.display = 'flex';
            break;
        case 'top-customers':
            document.getElementById('limitFilterGroup').style.display = 'flex';
            document.getElementById('branchFilterGroup').style.display = 'flex';
            break;
    }
}

async function loadReportFilters() {
    try {
        // Load branches
        const branches = await api.getBranches();
        const branchSelect = document.getElementById('reportBranchFilter');
        if (branchSelect && branches.success && branches.data) {
            branches.data.forEach(branch => {
                const option = document.createElement('option');
                option.value = branch.BranchID;
                option.textContent = branch.BranchName;
                branchSelect.appendChild(option);
            });
        }
        
        // Load employees
        const employees = await api.getEmployees();
        const employeeSelect = document.getElementById('reportEmployeeFilter');
        if (employeeSelect && employees.success && employees.data) {
            employees.data.forEach(employee => {
                const option = document.createElement('option');
                option.value = employee.EmployeeID;
                option.textContent = `${employee.FirstName} ${employee.LastName}`;
                employeeSelect.appendChild(option);
            });
        }
        
        // Load suppliers
        const suppliers = await api.getSuppliers();
        const supplierSelect = document.getElementById('reportSupplierFilter');
        if (supplierSelect && suppliers.success && suppliers.data) {
            suppliers.data.forEach(supplier => {
                const option = document.createElement('option');
                option.value = supplier.SupplierID;
                option.textContent = supplier.SupplierName;
                supplierSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading report filters:', error);
    }
}

async function generateReport() {
    const contentArea = document.getElementById('reportContent');
    if (!contentArea) return;
    
    // Show loading
    contentArea.innerHTML = '<div class="loading-placeholder"><div class="spinner"></div><p>Generating report...</p></div>';
    
    // Destroy existing charts
    Object.values(reportCharts).forEach(chart => {
        if (chart) chart.destroy();
    });
    reportCharts = {};
    
    // Get filter values
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;
    const branchId = document.getElementById('reportBranchFilter').value;
    const employeeId = document.getElementById('reportEmployeeFilter').value;
    const supplierId = document.getElementById('reportSupplierFilter').value;
    const threshold = document.getElementById('reportThreshold')?.value;
    const limit = document.getElementById('reportLimit')?.value;
    
    // Build params
    const params = {
        start_date: startDate,
        end_date: endDate
    };
    if (branchId) params.branch_id = branchId;
    if (employeeId) params.employee_id = employeeId;
    if (supplierId) params.supplier_id = supplierId;
    if (threshold) params.threshold = threshold;
    if (limit) params.limit = limit;
    
    try {
        const response = await api.getReport(currentReportType, params);
        
        if (response.success) {
            renderReport(response.data, currentReportType);
        } else {
            contentArea.innerHTML = `<div class="error-message">Error: ${response.message}</div>`;
        }
    } catch (error) {
        console.error('Error generating report:', error);
        contentArea.innerHTML = `<div class="error-message">Error generating report: ${error.message}</div>`;
    }
}

function renderReport(data, reportType) {
    const contentArea = document.getElementById('reportContent');
    if (!contentArea) return;
    
    let html = '';
    
    switch(reportType) {
        case 'sales-summary':
            html = renderSalesSummary(data);
            break;
        case 'sales-by-branch':
            html = renderSalesByBranch(data);
            break;
        case 'sales-by-employee':
            html = renderSalesByEmployee(data);
            break;
        case 'sales-by-product':
            html = renderSalesByProduct(data);
            break;
        case 'inventory-summary':
            html = renderInventorySummary(data);
            break;
        case 'inventory-low-stock':
            html = renderLowStock(data);
            break;
        case 'purchase-summary':
            html = renderPurchaseSummary(data);
            break;
        case 'financial-summary':
            html = renderFinancialSummary(data);
            break;
        case 'top-customers':
            html = renderTopCustomers(data);
            break;
        default:
            html = '<div class="error-message">Report type not supported</div>';
    }
    
    contentArea.innerHTML = html;
    
    // Initialize charts after rendering
    setTimeout(() => {
        initializeReportCharts(reportType, data);
    }, 100);
}

function renderSalesSummary(data) {
    const summary = data.summary || {};
    const daily = data.daily_breakdown || [];
    
    return `
        <div class="report-summary-cards">
            <div class="summary-card">
                <h3>Total Orders</h3>
                <p class="summary-value">${summary.total_orders || 0}</p>
            </div>
            <div class="summary-card">
                <h3>Total Revenue</h3>
                <p class="summary-value">$${parseFloat(summary.total_revenue || 0).toFixed(2)}</p>
            </div>
            <div class="summary-card">
                <h3>Average Order Value</h3>
                <p class="summary-value">$${parseFloat(summary.average_order_value || 0).toFixed(2)}</p>
            </div>
            <div class="summary-card">
                <h3>Items Sold</h3>
                <p class="summary-value">${summary.total_items_sold || 0}</p>
            </div>
            <div class="summary-card">
                <h3>Total Customers</h3>
                <p class="summary-value">${summary.total_customers || 0}</p>
            </div>
        </div>
        
        <div class="chart-container">
            <div class="chart-card">
                <h3>Daily Sales Trend</h3>
                <canvas id="dailySalesChart"></canvas>
            </div>
        </div>
        
        <div class="table-card">
            <h3>Daily Breakdown</h3>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Orders</th>
                            <th>Revenue</th>
                            <th>Items Sold</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${daily.map(day => `
                            <tr>
                                <td>${day.sale_date}</td>
                                <td>${day.order_count}</td>
                                <td>$${parseFloat(day.daily_revenue || 0).toFixed(2)}</td>
                                <td>${day.items_sold || 0}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderSalesByBranch(data) {
    const branches = data.branches || [];
    
    return `
        <div class="chart-container">
            <div class="chart-card">
                <h3>Revenue by Branch</h3>
                <canvas id="branchRevenueChart"></canvas>
            </div>
        </div>
        
        <div class="table-card">
            <h3>Branch Performance</h3>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Branch</th>
                            <th>City</th>
                            <th>Orders</th>
                            <th>Customers</th>
                            <th>Revenue</th>
                            <th>Avg Order Value</th>
                            <th>Items Sold</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${branches.map(branch => `
                            <tr>
                                <td>${branch.BranchName || 'N/A'}</td>
                                <td>${branch.City || 'N/A'}</td>
                                <td>${branch.order_count || 0}</td>
                                <td>${branch.customer_count || 0}</td>
                                <td>$${parseFloat(branch.total_revenue || 0).toFixed(2)}</td>
                                <td>$${parseFloat(branch.average_order_value || 0).toFixed(2)}</td>
                                <td>${branch.items_sold || 0}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderSalesByEmployee(data) {
    const employees = data.employees || [];
    
    return `
        <div class="chart-container">
            <div class="chart-card">
                <h3>Revenue by Employee</h3>
                <canvas id="employeeRevenueChart"></canvas>
            </div>
        </div>
        
        <div class="table-card">
            <h3>Employee Performance</h3>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Employee</th>
                            <th>Position</th>
                            <th>Branch</th>
                            <th>Orders</th>
                            <th>Revenue</th>
                            <th>Avg Order Value</th>
                            <th>Items Sold</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${employees.map(emp => `
                            <tr>
                                <td>${emp.FirstName} ${emp.LastName}</td>
                                <td>${emp.Position || 'N/A'}</td>
                                <td>${emp.BranchName || 'N/A'}</td>
                                <td>${emp.order_count || 0}</td>
                                <td>$${parseFloat(emp.total_revenue || 0).toFixed(2)}</td>
                                <td>$${parseFloat(emp.average_order_value || 0).toFixed(2)}</td>
                                <td>${emp.items_sold || 0}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderSalesByProduct(data) {
    const products = data.products || [];
    
    return `
        <div class="chart-container">
            <div class="chart-card">
                <h3>Top Products by Revenue</h3>
                <canvas id="productRevenueChart"></canvas>
            </div>
        </div>
        
        <div class="table-card">
            <h3>Product Sales</h3>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Variant</th>
                            <th>Quantity Sold</th>
                            <th>Revenue</th>
                            <th>Avg Price</th>
                            <th>Orders</th>
                            <th>Branches</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${products.map(prod => `
                            <tr>
                                <td>${prod.ItemName || 'N/A'}</td>
                                <td>${prod.SKU || 'N/A'}</td>
                                <td>${prod.Variant || 'N/A'}</td>
                                <td>${prod.total_quantity_sold || 0}</td>
                                <td>$${parseFloat(prod.total_revenue || 0).toFixed(2)}</td>
                                <td>$${parseFloat(prod.average_price || 0).toFixed(2)}</td>
                                <td>${prod.times_ordered || 0}</td>
                                <td>${prod.branches_sold_at || 0}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderInventorySummary(data) {
    const summary = data.summary || {};
    const byBranch = data.by_branch || [];
    
    return `
        <div class="report-summary-cards">
            <div class="summary-card">
                <h3>Total Products</h3>
                <p class="summary-value">${summary.total_products || 0}</p>
            </div>
            <div class="summary-card">
                <h3>Total Quantity</h3>
                <p class="summary-value">${summary.total_quantity || 0}</p>
            </div>
            <div class="summary-card">
                <h3>Inventory Value</h3>
                <p class="summary-value">$${parseFloat(summary.total_inventory_value || 0).toFixed(2)}</p>
            </div>
            <div class="summary-card">
                <h3>Out of Stock</h3>
                <p class="summary-value negative">${summary.out_of_stock_count || 0}</p>
            </div>
            <div class="summary-card">
                <h3>Low Stock</h3>
                <p class="summary-value warning">${summary.low_stock_count || 0}</p>
            </div>
        </div>
        
        <div class="chart-container">
            <div class="chart-card">
                <h3>Inventory by Branch</h3>
                <canvas id="inventoryByBranchChart"></canvas>
            </div>
        </div>
        
        <div class="table-card">
            <h3>Branch Inventory Details</h3>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Branch</th>
                            <th>Products</th>
                            <th>Total Quantity</th>
                            <th>Inventory Value</th>
                            <th>Out of Stock</th>
                            <th>Low Stock</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${byBranch.map(branch => `
                            <tr>
                                <td>${branch.BranchName || 'N/A'}</td>
                                <td>${branch.product_count || 0}</td>
                                <td>${branch.total_quantity || 0}</td>
                                <td>$${parseFloat(branch.inventory_value || 0).toFixed(2)}</td>
                                <td>${branch.out_of_stock || 0}</td>
                                <td>${branch.low_stock || 0}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderLowStock(data) {
    const items = data.low_stock_items || [];
    
    return `
        <div class="alert-banner">
            <i class="fas fa-exclamation-triangle"></i>
            <span>Found ${data.total_items || 0} items with low stock (threshold: ${data.threshold || 10})</span>
        </div>
        
        <div class="table-card">
            <h3>Low Stock Items</h3>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Variant</th>
                            <th>Branch</th>
                            <th>Quantity</th>
                            <th>Status</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => `
                            <tr class="${item.stock_status === 'Out of Stock' ? 'danger' : 'warning'}">
                                <td>${item.ItemName || 'N/A'}</td>
                                <td>${item.SKU || 'N/A'}</td>
                                <td>${item.Variant || 'N/A'}</td>
                                <td>${item.BranchName || 'N/A'}</td>
                                <td>${item.Quantity || 0}</td>
                                <td><span class="badge ${item.stock_status === 'Out of Stock' ? 'badge-danger' : 'badge-warning'}">${item.stock_status}</span></td>
                                <td>$${parseFloat(item.inventory_value || 0).toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderPurchaseSummary(data) {
    const summary = data.summary || {};
    const bySupplier = data.by_supplier || [];
    
    return `
        <div class="report-summary-cards">
            <div class="summary-card">
                <h3>Total Orders</h3>
                <p class="summary-value">${summary.total_orders || 0}</p>
            </div>
            <div class="summary-card">
                <h3>Total Purchases</h3>
                <p class="summary-value">$${parseFloat(summary.total_purchases || 0).toFixed(2)}</p>
            </div>
            <div class="summary-card">
                <h3>Average Order Value</h3>
                <p class="summary-value">$${parseFloat(summary.average_order_value || 0).toFixed(2)}</p>
            </div>
            <div class="summary-card">
                <h3>Items Purchased</h3>
                <p class="summary-value">${summary.total_items_purchased || 0}</p>
            </div>
            <div class="summary-card">
                <h3>Suppliers</h3>
                <p class="summary-value">${summary.total_suppliers || 0}</p>
            </div>
        </div>
        
        <div class="chart-container">
            <div class="chart-card">
                <h3>Purchases by Supplier</h3>
                <canvas id="supplierPurchasesChart"></canvas>
            </div>
        </div>
        
        <div class="table-card">
            <h3>Supplier Performance</h3>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Supplier</th>
                            <th>Orders</th>
                            <th>Total Purchases</th>
                            <th>Avg Order Value</th>
                            <th>Items Purchased</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${bySupplier.map(supplier => `
                            <tr>
                                <td>${supplier.SupplierName || 'N/A'}</td>
                                <td>${supplier.order_count || 0}</td>
                                <td>$${parseFloat(supplier.total_purchases || 0).toFixed(2)}</td>
                                <td>$${parseFloat(supplier.average_order_value || 0).toFixed(2)}</td>
                                <td>${supplier.items_purchased || 0}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderFinancialSummary(data) {
    const revenue = data.revenue || {};
    const costs = data.costs || {};
    const profit = data.profit || {};
    const payments = data.payments || {};
    
    return `
        <div class="report-summary-cards">
            <div class="summary-card revenue">
                <h3>Total Revenue</h3>
                <p class="summary-value">$${parseFloat(revenue.total_sales || 0).toFixed(2)}</p>
                <small>${revenue.sales_count || 0} sales</small>
            </div>
            <div class="summary-card cost">
                <h3>Total Costs</h3>
                <p class="summary-value">$${parseFloat(costs.total_purchases || 0).toFixed(2)}</p>
            </div>
            <div class="summary-card profit">
                <h3>Gross Profit</h3>
                <p class="summary-value">$${parseFloat(profit.gross_profit || 0).toFixed(2)}</p>
                <small>${profit.profit_margin_percent || 0}% margin</small>
            </div>
            <div class="summary-card">
                <h3>Payments Received</h3>
                <p class="summary-value">$${parseFloat(payments.total_received || 0).toFixed(2)}</p>
                <small>${payments.payment_count || 0} payments</small>
            </div>
        </div>
        
        <div class="chart-container">
            <div class="chart-card">
                <h3>Financial Overview</h3>
                <canvas id="financialChart"></canvas>
            </div>
        </div>
    `;
}

function renderTopProducts(data) {
    const products = data.top_products || [];
    
    return `
        <div class="chart-container">
            <div class="chart-card">
                <h3>Top Products by Revenue</h3>
                <canvas id="reportTopProductsChart"></canvas>
            </div>
        </div>
        
        <div class="table-card">
            <h3>Top Products</h3>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Rank</th>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Variant</th>
                            <th>Quantity Sold</th>
                            <th>Revenue</th>
                            <th>Orders</th>
                            <th>Avg Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${products.map((prod, index) => `
                            <tr>
                                <td>${index + 1}</td>
                                <td>${prod.ItemName || 'N/A'}</td>
                                <td>${prod.SKU || 'N/A'}</td>
                                <td>${prod.Variant || 'N/A'}</td>
                                <td>${prod.total_sold || 0}</td>
                                <td>$${parseFloat(prod.total_revenue || 0).toFixed(2)}</td>
                                <td>${prod.order_count || 0}</td>
                                <td>$${parseFloat(prod.average_price || 0).toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderTopCustomers(data) {
    const customers = data.top_customers || [];
    
    return `
        <div class="chart-container">
            <div class="chart-card">
                <h3>Top Customers by Spending</h3>
                <canvas id="reportTopCustomersChart"></canvas>
            </div>
        </div>
        
        <div class="table-card">
            <h3>Top Customers</h3>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Rank</th>
                            <th>Customer</th>
                            <th>Phone</th>
                            <th>Orders</th>
                            <th>Total Spent</th>
                            <th>Avg Order Value</th>
                            <th>Last Purchase</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${customers.map((cust, index) => `
                            <tr>
                                <td>${index + 1}</td>
                                <td>${cust.FirstName} ${cust.LastName}</td>
                                <td>${cust.Phone || 'N/A'}</td>
                                <td>${cust.order_count || 0}</td>
                                <td>$${parseFloat(cust.total_spent || 0).toFixed(2)}</td>
                                <td>$${parseFloat(cust.average_order_value || 0).toFixed(2)}</td>
                                <td>${cust.last_purchase_date ? new Date(cust.last_purchase_date).toLocaleDateString() : 'N/A'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function initializeReportCharts(reportType, data) {
    switch(reportType) {
        case 'sales-summary':
            if (data.daily_breakdown) {
                createDailySalesChart(data.daily_breakdown);
            }
            break;
        case 'sales-by-branch':
            if (data.branches) {
                createBranchRevenueChart(data.branches);
            }
            break;
        case 'sales-by-employee':
            if (data.employees) {
                createEmployeeRevenueChart(data.employees);
            }
            break;
        case 'sales-by-product':
            if (data.products) {
                createProductRevenueChart(data.products.slice(0, 10));
            }
            break;
        case 'inventory-summary':
            if (data.by_branch) {
                createInventoryByBranchChart(data.by_branch);
            }
            break;
        case 'purchase-summary':
            if (data.by_supplier) {
                createSupplierPurchasesChart(data.by_supplier);
            }
            break;
        case 'financial-summary':
            createFinancialChart(data);
            break;
        case 'top-customers':
            if (data.top_customers) {
                createTopCustomersChart(data.top_customers);
            }
            break;
    }
}

function createDailySalesChart(dailyData) {
    const ctx = document.getElementById('dailySalesChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (reportCharts.dailySales) {
        reportCharts.dailySales.destroy();
    }
    
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const labels = dailyData.map(d => new Date(d.sale_date).toLocaleDateString()).reverse();
    const revenue = dailyData.map(d => parseFloat(d.daily_revenue || 0)).reverse();
    const orders = dailyData.map(d => d.order_count || 0).reverse();
    
    reportCharts.dailySales = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue ($)',
                data: revenue,
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                yAxisID: 'y',
                tension: 0.1
            }, {
                label: 'Orders',
                data: orders,
                borderColor: 'rgb(255, 99, 132)',
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                yAxisID: 'y1',
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Revenue ($)'
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Orders'
                    },
                    grid: {
                        drawOnChartArea: false,
                    },
                }
            }
        }
    });
}

function createBranchRevenueChart(branches) {
    const ctx = document.getElementById('branchRevenueChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (reportCharts.branchRevenue) {
        reportCharts.branchRevenue.destroy();
    }
    
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const labels = branches.map(b => b.BranchName || 'N/A');
    const revenue = branches.map(b => parseFloat(b.total_revenue || 0));
    
    reportCharts.branchRevenue = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue ($)',
                data: revenue,
                backgroundColor: 'rgba(54, 162, 235, 0.5)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Revenue ($)'
                    }
                }
            }
        }
    });
}

function createEmployeeRevenueChart(employees) {
    const ctx = document.getElementById('employeeRevenueChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (reportCharts.employeeRevenue) {
        reportCharts.employeeRevenue.destroy();
    }
    
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const labels = employees.map(e => `${e.FirstName} ${e.LastName}`);
    const revenue = employees.map(e => parseFloat(e.total_revenue || 0));
    
    reportCharts.employeeRevenue = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue ($)',
                data: revenue,
                backgroundColor: 'rgba(255, 159, 64, 0.5)',
                borderColor: 'rgba(255, 159, 64, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Revenue ($)'
                    }
                }
            }
        }
    });
}

function createProductRevenueChart(products) {
    const ctx = document.getElementById('productRevenueChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (reportCharts.productRevenue) {
        reportCharts.productRevenue.destroy();
    }
    
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const labels = products.map(p => p.ItemName || p.SKU || 'N/A').slice(0, 10);
    const revenue = products.map(p => parseFloat(p.total_revenue || 0)).slice(0, 10);
    
    reportCharts.productRevenue = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue ($)',
                data: revenue,
                backgroundColor: 'rgba(153, 102, 255, 0.5)',
                borderColor: 'rgba(153, 102, 255, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Revenue ($)'
                    }
                }
            }
        }
    });
}

function createInventoryByBranchChart(branches) {
    const ctx = document.getElementById('inventoryByBranchChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (reportCharts.inventoryByBranch) {
        reportCharts.inventoryByBranch.destroy();
    }
    
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const labels = branches.map(b => b.BranchName || 'N/A');
    const values = branches.map(b => parseFloat(b.inventory_value || 0));
    
    reportCharts.inventoryByBranch = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Inventory Value ($)',
                data: values,
                backgroundColor: 'rgba(75, 192, 192, 0.5)',
                borderColor: 'rgba(75, 192, 192, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Inventory Value ($)'
                    }
                }
            }
        }
    });
}

function createSupplierPurchasesChart(suppliers) {
    const ctx = document.getElementById('supplierPurchasesChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (reportCharts.supplierPurchases) {
        reportCharts.supplierPurchases.destroy();
    }
    
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const labels = suppliers.map(s => s.SupplierName || 'N/A');
    const purchases = suppliers.map(s => parseFloat(s.total_purchases || 0));
    
    reportCharts.supplierPurchases = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Purchases ($)',
                data: purchases,
                backgroundColor: 'rgba(255, 99, 132, 0.5)',
                borderColor: 'rgba(255, 99, 132, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Purchases ($)'
                    }
                }
            }
        }
    });
}

function createFinancialChart(data) {
    const ctx = document.getElementById('financialChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (reportCharts.financial) {
        reportCharts.financial.destroy();
    }
    
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const revenue = parseFloat(data.revenue?.total_sales || 0);
    const costs = parseFloat(data.costs?.total_purchases || 0);
    const profit = parseFloat(data.profit?.gross_profit || 0);
    
    reportCharts.financial = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Revenue', 'Costs', 'Profit'],
            datasets: [{
                data: [revenue, costs, profit],
                backgroundColor: [
                    'rgba(75, 192, 192, 0.5)',
                    'rgba(255, 99, 132, 0.5)',
                    'rgba(54, 162, 235, 0.5)'
                ],
                borderColor: [
                    'rgba(75, 192, 192, 1)',
                    'rgba(255, 99, 132, 1)',
                    'rgba(54, 162, 235, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function createTopProductsChart(products) {
    const ctx = document.getElementById('reportTopProductsChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (reportCharts.topProducts) {
        reportCharts.topProducts.destroy();
    }
    
    // Also check if Chart.js has a chart instance on this canvas
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const labels = products.map(p => p.ItemName || p.SKU || 'N/A');
    const revenue = products.map(p => parseFloat(p.total_revenue || 0));
    
    reportCharts.topProducts = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue ($)',
                data: revenue,
                backgroundColor: 'rgba(255, 206, 86, 0.5)',
                borderColor: 'rgba(255, 206, 86, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Revenue ($)'
                    }
                }
            }
        }
    });
}

function createTopCustomersChart(customers) {
    const ctx = document.getElementById('reportTopCustomersChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (reportCharts.topCustomers) {
        reportCharts.topCustomers.destroy();
    }
    
    // Also check if Chart.js has a chart instance on this canvas
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const labels = customers.map(c => `${c.FirstName} ${c.LastName}`);
    const spending = customers.map(c => parseFloat(c.total_spent || 0));
    
    reportCharts.topCustomers = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total Spent ($)',
                data: spending,
                backgroundColor: 'rgba(153, 102, 255, 0.5)',
                borderColor: 'rgba(153, 102, 255, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Total Spent ($)'
                    }
                }
            }
        }
    });
}

function exportReport() {
    // Simple CSV export functionality
    const contentArea = document.getElementById('reportContent');
    if (!contentArea) return;
    
    const tables = contentArea.querySelectorAll('table');
    if (tables.length === 0) {
        alert('No data to export');
        return;
    }
    
    // Export the first table found
    const table = tables[0];
    let csv = [];
    const rows = table.querySelectorAll('tr');
    
    rows.forEach(row => {
        const cols = row.querySelectorAll('th, td');
        const rowData = Array.from(cols).map(col => {
            return '"' + col.textContent.trim().replace(/"/g, '""') + '"';
        });
        csv.push(rowData.join(','));
    });
    
    const csvContent = csv.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentReportType}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
}

