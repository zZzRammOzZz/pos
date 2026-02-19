// Sales Management Page
let salesPageInitialized = false;

async function loadSalesPageContent() {
    const page = document.getElementById('sales-page');
    
    if (!salesPageInitialized) {
        page.innerHTML = `
            <div class="page-header">
                <h2>Sales Management</h2>
                <button class="btn btn-primary" onclick="showCreateSalesOrderModal()">
                    <i class="fas fa-plus"></i> New Sale
                </button>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Date Range:</label>
                    <input type="date" id="salesStartDate" class="filter-input">
                    <span>to</span>
                    <input type="date" id="salesEndDate" class="filter-input">
                </div>
                <div class="filter-group">
                    <label>Branch:</label>
                    <select id="salesBranchFilter" class="filter-input">
                        <option value="">All Branches</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>Employee:</label>
                    <select id="salesEmployeeFilter" class="filter-input">
                        <option value="">All Employees</option>
                    </select>
                </div>
                <button class="btn btn-secondary" onclick="filterSales()">
                    <i class="fas fa-filter"></i> Filter
                </button>
            </div>

            <div class="table-card">
                <div class="table-header">
                    <h3>Sales Orders</h3>
                    <div class="table-actions">
                        <button class="btn btn-secondary" onclick="refreshSales()">
                            <i class="fas fa-sync"></i> Refresh
                        </button>
                    </div>
                </div>
                <div class="table-container">
                    <table id="salesTable">
                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Customer</th>
                                <th>Employee</th>
                                <th>Branch</th>
                                <th>Amount</th>
                                <th>Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="salesTableBody">
                            <tr><td colspan="7" class="loading">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        salesPageInitialized = true;
    }

    await loadSalesData();
    await loadBranchesForFilter();
    await loadEmployeesForFilter();
}

async function loadSalesData() {
    try {
        const startDate = document.getElementById('salesStartDate')?.value || getFirstDayOfMonth();
        const endDate = document.getElementById('salesEndDate')?.value || getToday();
        const branchId = document.getElementById('salesBranchFilter')?.value || '';
        const employeeId = document.getElementById('salesEmployeeFilter')?.value || '';

        const params = {};
        if (branchId) params.branch_id = branchId;
        if (employeeId) params.employee_id = employeeId;

        const response = await api.getSalesOrders(params);
        
        if (response.success && response.data) {
            displaySalesTable(response.data);
        } else {
            document.getElementById('salesTableBody').innerHTML = 
                '<tr><td colspan="7" class="loading">No sales orders found</td></tr>';
        }
    } catch (error) {
        console.error('Error loading sales:', error);
        document.getElementById('salesTableBody').innerHTML = 
            '<tr><td colspan="7" class="loading" style="color: red;">Error loading sales data</td></tr>';
    }
}

function displaySalesTable(orders) {
    const tbody = document.getElementById('salesTableBody');
    
    if (!orders || orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="loading">No sales orders found</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(order => `
        <tr>
            <td><strong>${order.SalesOrderID.substring(0, 8)}...</strong></td>
            <td>${order.CustomerFirstName || ''} ${order.CustomerLastName || ''}</td>
            <td>${order.EmployeeFirstName || ''} ${order.EmployeeLastName || ''}</td>
            <td>${order.BranchName || 'N/A'}</td>
            <td><strong>${formatCurrency(order.TotalAmount || 0)}</strong></td>
            <td>${formatDate(order.OrderDate)}</td>
            <td>
                <button class="btn-icon" onclick="viewSalesOrder('${order.SalesOrderID}')" title="View">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

async function loadBranchesForFilter() {
    try {
        const response = await api.getBranches();
        if (response.success && response.data) {
            const select = document.getElementById('salesBranchFilter');
            if (select) {
                response.data.forEach(branch => {
                    const option = document.createElement('option');
                    option.value = branch.BranchID;
                    option.textContent = branch.BranchName;
                    select.appendChild(option);
                });
            }
        }
    } catch (error) {
        console.error('Error loading branches:', error);
    }
}

async function loadEmployeesForFilter() {
    try {
        const response = await api.getEmployees();
        if (response.success && response.data) {
            const select = document.getElementById('salesEmployeeFilter');
            if (select) {
                response.data.forEach(employee => {
                    const option = document.createElement('option');
                    option.value = employee.EmployeeID;
                    option.textContent = `${employee.FirstName} ${employee.LastName}`;
                    select.appendChild(option);
                });
            }
        }
    } catch (error) {
        console.error('Error loading employees:', error);
    }
}

window.filterSales = function() {
    loadSalesData();
}

window.refreshSales = function() {
    loadSalesData();
}

window.viewSalesOrder = async function(orderId) {
    try {
        const response = await api.getById('sales-orders', orderId);
        if (response.success && response.data) {
            const order = response.data;
            const modalContent = `
                <h2>Sales Order Details</h2>
                <div class="order-details">
                    <div class="detail-row">
                        <strong>Order ID:</strong> ${order.SalesOrderID}
                    </div>
                    <div class="detail-row">
                        <strong>Customer:</strong> ${order.CustomerFirstName || ''} ${order.CustomerLastName || ''}
                    </div>
                    <div class="detail-row">
                        <strong>Employee:</strong> ${order.EmployeeFirstName || ''} ${order.EmployeeLastName || ''}
                    </div>
                    <div class="detail-row">
                        <strong>Branch:</strong> ${order.BranchName || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Date:</strong> ${formatDate(order.OrderDate)}
                    </div>
                    <div class="detail-row">
                        <strong>Total Amount:</strong> <span style="font-size: 1.2em; color: var(--success);">${formatCurrency(order.TotalAmount || 0)}</span>
                    </div>
                    <h3 style="margin-top: 1.5rem;">Items</h3>
                    <table style="width: 100%; margin-top: 1rem;">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Quantity</th>
                                <th>Unit Price</th>
                                <th>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(order.items || []).map(item => `
                                <tr>
                                    <td>${item.ItemName || item.SKU || 'Product'}</td>
                                    <td>${item.Quantity}</td>
                                    <td>${formatCurrency(item.UnitPrice || 0)}</td>
                                    <td><strong>${formatCurrency((item.Quantity || 0) * (item.UnitPrice || 0))}</strong></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error viewing order:', error);
        alert('Error loading order details');
    }
}

window.showCreateSalesOrderModal = async function() {
    // Load customers, employees, branches, and products
    try {
        const [customersRes, employeesRes, branchesRes, productsRes] = await Promise.all([
            api.getCustomers(),
            api.getEmployees(),
            api.getBranches(),
            api.getProducts()
        ]);

        const customers = customersRes.success ? customersRes.data : [];
        const employees = employeesRes.success ? employeesRes.data : [];
        const branches = branchesRes.success ? branchesRes.data : [];
        const products = productsRes.success ? productsRes.data : [];

        const modalContent = `
            <h2>Create New Sales Order</h2>
            <form id="createSalesOrderForm" onsubmit="createSalesOrder(event)">
                <div class="form-group">
                    <label>Customer *</label>
                    <select id="salesCustomer" required>
                        <option value="">Select Customer</option>
                        ${customers.map(c => `<option value="${c.CustomerID}">${c.FirstName} ${c.LastName}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Employee *</label>
                    <select id="salesEmployee" required>
                        <option value="">Select Employee</option>
                        ${employees.map(e => `<option value="${e.EmployeeID}">${e.FirstName} ${e.LastName}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Branch *</label>
                    <select id="salesBranch" required>
                        <option value="">Select Branch</option>
                        ${branches.map(b => `<option value="${b.BranchID}">${b.BranchName}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Order Items *</label>
                    <div id="orderItems">
                        <div class="order-item-row">
                            <select class="item-product" required>
                                <option value="">Select Product</option>
                                ${products.map(p => `<option value="${p.ProductID}" data-price="${p.UnitPrice || 0}">${p.SKU || 'Product'} - ${formatCurrency(p.UnitPrice || 0)}</option>`).join('')}
                            </select>
                            <input type="number" class="item-quantity" placeholder="Qty" min="1" required>
                            <span class="item-total">$0.00</span>
                            <button type="button" class="btn-icon" onclick="removeOrderItem(this)">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    <button type="button" class="btn btn-secondary" onclick="addOrderItem()" style="margin-top: 0.5rem;">
                        <i class="fas fa-plus"></i> Add Item
                    </button>
                    <div style="margin-top: 1rem; padding: 1rem; background: var(--bg); border-radius: 0.5rem;">
                        <strong>Total: <span id="orderTotal">$0.00</span></strong>
                    </div>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Create Order</button>
                </div>
            </form>
        `;
        showModal(modalContent);
        setupOrderItemListeners();
    } catch (error) {
        console.error('Error loading form data:', error);
        alert('Error loading form data');
    }
}

window.addOrderItem = function() {
    const container = document.getElementById('orderItems');
    const products = Array.from(document.querySelectorAll('.item-product option')).map(opt => ({
        value: opt.value,
        text: opt.text,
        price: opt.dataset.price
    })).filter(opt => opt.value);

    const newItem = document.createElement('div');
    newItem.className = 'order-item-row';
    newItem.innerHTML = `
        <select class="item-product" required>
            <option value="">Select Product</option>
            ${products.map(p => `<option value="${p.value}" data-price="${p.price}">${p.text}</option>`).join('')}
        </select>
        <input type="number" class="item-quantity" placeholder="Qty" min="1" required>
        <span class="item-total">$0.00</span>
        <button type="button" class="btn-icon" onclick="removeOrderItem(this)">
            <i class="fas fa-trash"></i>
        </button>
    `;
    container.appendChild(newItem);
    setupOrderItemListeners();
}

window.removeOrderItem = function(btn) {
    btn.closest('.order-item-row').remove();
    updateOrderTotal();
}

function setupOrderItemListeners() {
    document.querySelectorAll('.item-product, .item-quantity').forEach(el => {
        el.removeEventListener('change', updateOrderTotal);
        el.removeEventListener('input', updateOrderTotal);
        el.addEventListener('change', updateOrderTotal);
        el.addEventListener('input', updateOrderTotal);
    });
}

function updateOrderTotal() {
    let total = 0;
    document.querySelectorAll('.order-item-row').forEach(row => {
        const productSelect = row.querySelector('.item-product');
        const quantityInput = row.querySelector('.item-quantity');
        const totalSpan = row.querySelector('.item-total');
        
        if (productSelect && quantityInput) {
            const price = parseFloat(productSelect.selectedOptions[0]?.dataset.price || 0);
            const quantity = parseFloat(quantityInput.value || 0);
            const itemTotal = price * quantity;
            total += itemTotal;
            totalSpan.textContent = formatCurrency(itemTotal);
        }
    });
    document.getElementById('orderTotal').textContent = formatCurrency(total);
}

window.createSalesOrder = async function(event) {
    event.preventDefault();
    
    const customerId = document.getElementById('salesCustomer').value;
    const employeeId = document.getElementById('salesEmployee').value;
    const branchId = document.getElementById('salesBranch').value;
    
    const items = [];
    document.querySelectorAll('.order-item-row').forEach(row => {
        const productId = row.querySelector('.item-product').value;
        const quantity = row.querySelector('.item-quantity').value;
        if (productId && quantity) {
            const price = parseFloat(row.querySelector('.item-product').selectedOptions[0].dataset.price || 0);
            items.push({
                ProductID: productId,
                Quantity: parseInt(quantity),
                UnitPrice: price
            });
        }
    });

    if (items.length === 0) {
        alert('Please add at least one item to the order');
        return;
    }

    try {
        const response = await api.createSalesOrder({
            CustomerID: customerId,
            EmployeeID: employeeId,
            BranchID: branchId,
            details: items
        });

        if (response.success) {
            alert('Sales order created successfully!');
            const modal = document.getElementById('modal');
            if (modal) modal.classList.remove('active');
            loadSalesData();
        } else {
            alert(response.message || 'Failed to create order');
        }
    } catch (error) {
        console.error('Error creating order:', error);
        const errorMsg = error.message || 'Unknown error';
        if (errorMsg.includes('stock')) {
            alert('Error: ' + errorMsg + '\n\nPlease check stock availability.');
        } else {
            alert('Error creating order: ' + errorMsg);
        }
    }
}

