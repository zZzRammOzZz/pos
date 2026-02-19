// Customers Management Page
let customersPageInitialized = false;

window.loadCustomersPageContent = async function() {
    const page = document.getElementById('customers-page');
    
    if (!customersPageInitialized) {
        page.innerHTML = `
            <div class="page-header">
                <h2>Customers Management</h2>
                <button class="btn btn-primary" onclick="showCreateCustomerModal()">
                    <i class="fas fa-plus"></i> New Customer
                </button>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Search:</label>
                    <input type="text" id="customersSearch" class="filter-input" placeholder="Search by name or phone...">
                </div>
                <button class="btn btn-secondary" onclick="filterCustomers()">
                    <i class="fas fa-filter"></i> Filter
                </button>
                <button class="btn btn-secondary" onclick="refreshCustomers()">
                    <i class="fas fa-sync"></i> Refresh
                </button>
            </div>

            <div class="table-card">
                <div class="table-header">
                    <h3>Customers</h3>
                    <div class="table-actions">
                        <span id="customersCount">0 customers</span>
                    </div>
                </div>
                <div class="table-container">
                    <table id="customersTable">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Phone</th>
                                <th>Total Orders</th>
                                <th>Total Spent</th>
                                <th>Last Purchase</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="customersTableBody">
                            <tr><td colspan="6" class="loading">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        customersPageInitialized = true;
    }

    await loadCustomersData();
}

async function loadCustomersData() {
    try {
        const searchTerm = document.getElementById('customersSearch')?.value || '';

        const response = await api.getCustomers();
        
        if (response.success && response.data) {
            let customers = response.data;
            
            // Client-side search filtering
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                customers = customers.filter(customer => 
                    (customer.FirstName && customer.FirstName.toLowerCase().includes(search)) ||
                    (customer.LastName && customer.LastName.toLowerCase().includes(search)) ||
                    (customer.Phone && customer.Phone.includes(search))
                );
            }
            
            // Load order statistics for each customer
            await enrichCustomersWithStats(customers);
            
            displayCustomersTable(customers);
            document.getElementById('customersCount').textContent = `${customers.length} customers`;
        } else {
            document.getElementById('customersTableBody').innerHTML = 
                '<tr><td colspan="6" class="loading">No customers found</td></tr>';
            document.getElementById('customersCount').textContent = '0 customers';
        }
    } catch (error) {
        console.error('Error loading customers:', error);
        document.getElementById('customersTableBody').innerHTML = 
            '<tr><td colspan="6" class="loading" style="color: red;">Error loading customers</td></tr>';
    }
}

async function enrichCustomersWithStats(customers) {
    // Load sales orders for each customer to get stats
    try {
        const salesResponse = await api.getSalesOrders({});
        if (salesResponse.success && salesResponse.data) {
            const orders = salesResponse.data;
            
            customers.forEach(customer => {
                const customerOrders = orders.filter(order => order.CustomerID === customer.CustomerID);
                customer.totalOrders = customerOrders.length;
                customer.totalSpent = customerOrders.reduce((sum, order) => sum + (parseFloat(order.TotalAmount) || 0), 0);
                customer.lastPurchase = customerOrders.length > 0 
                    ? customerOrders.sort((a, b) => new Date(b.OrderDate) - new Date(a.OrderDate))[0].OrderDate
                    : null;
            });
        }
    } catch (error) {
        console.error('Error loading customer stats:', error);
        // Continue without stats
        customers.forEach(customer => {
            customer.totalOrders = 0;
            customer.totalSpent = 0;
            customer.lastPurchase = null;
        });
    }
}

function displayCustomersTable(customers) {
    const tbody = document.getElementById('customersTableBody');
    
    if (!customers || customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No customers found</td></tr>';
        return;
    }

    tbody.innerHTML = customers.map(customer => {
        const fullName = `${customer.FirstName || ''} ${customer.LastName || ''}`.trim() || 'N/A';
        return `
            <tr>
                <td><strong>${fullName}</strong></td>
                <td>${customer.Phone || '-'}</td>
                <td>${customer.totalOrders || 0}</td>
                <td><strong>${formatCurrency(customer.totalSpent || 0)}</strong></td>
                <td>${customer.lastPurchase ? formatDate(customer.lastPurchase) : 'Never'}</td>
                <td>
                    <button class="btn-icon" onclick="viewCustomer('${customer.CustomerID}')" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon" onclick="editCustomer('${customer.CustomerID}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="deleteCustomer('${customer.CustomerID}')" title="Delete" style="color: var(--danger);">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

window.filterCustomers = function() {
    loadCustomersData();
}

window.refreshCustomers = function() {
    loadCustomersData();
}

window.viewCustomer = async function(customerId) {
    try {
        const [customerRes, ordersRes] = await Promise.all([
            api.getById('customers', customerId),
            api.getSalesOrders({ customer_id: customerId })
        ]);

        if (customerRes.success && customerRes.data) {
            const customer = customerRes.data;
            const orders = ordersRes.success ? ordersRes.data : [];
            
            const totalSpent = orders.reduce((sum, order) => sum + (parseFloat(order.TotalAmount) || 0), 0);
            const averageOrder = orders.length > 0 ? totalSpent / orders.length : 0;

            const modalContent = `
                <h2>Customer Details</h2>
                <div class="order-details">
                    <div class="detail-row">
                        <strong>Customer ID:</strong> ${customer.CustomerID}
                    </div>
                    <div class="detail-row">
                        <strong>Name:</strong> ${customer.FirstName || ''} ${customer.LastName || ''}
                    </div>
                    <div class="detail-row">
                        <strong>Phone:</strong> ${customer.Phone || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Total Orders:</strong> ${orders.length}
                    </div>
                    <div class="detail-row">
                        <strong>Total Spent:</strong> <span style="font-size: 1.2em; color: var(--success);">${formatCurrency(totalSpent)}</span>
                    </div>
                    <div class="detail-row">
                        <strong>Average Order Value:</strong> ${formatCurrency(averageOrder)}
                    </div>
                </div>

                ${orders.length > 0 ? `
                    <h3 style="margin-top: 1.5rem;">Order History</h3>
                    <div style="max-height: 400px; overflow-y: auto;">
                        <table style="width: 100%; margin-top: 1rem;">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Date</th>
                                    <th>Amount</th>
                                    <th>Branch</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${orders.map(order => `
                                    <tr>
                                        <td>${order.SalesOrderID.substring(0, 8)}...</td>
                                        <td>${formatDate(order.OrderDate)}</td>
                                        <td><strong>${formatCurrency(order.TotalAmount || 0)}</strong></td>
                                        <td>${order.BranchName || 'N/A'}</td>
                                        <td>
                                            <button class="btn-icon" onclick="viewOrderFromCustomer('${order.SalesOrderID}')" title="View Order">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                ` : '<p style="margin-top: 1.5rem; color: var(--text-light);">No orders yet</p>'}
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error viewing customer:', error);
        alert('Error loading customer details');
    }
}

window.viewOrderFromCustomer = async function(orderId) {
    // Reuse the viewSalesOrder function from sales.js
    if (typeof viewSalesOrder === 'function') {
        viewSalesOrder(orderId);
    } else {
        // Fallback: load sales page script and then view
        const script = document.createElement('script');
        script.src = 'pages/sales.js';
        script.onload = () => {
            if (typeof viewSalesOrder === 'function') {
                viewSalesOrder(orderId);
            }
        };
        document.head.appendChild(script);
    }
}

window.showCreateCustomerModal = function() {
    const modalContent = `
        <h2>Create New Customer</h2>
        <form id="createCustomerForm" onsubmit="createCustomer(event)">
            <div class="form-group">
                <label>First Name</label>
                <input type="text" id="customerFirstName" placeholder="First name">
            </div>
            <div class="form-group">
                <label>Last Name</label>
                <input type="text" id="customerLastName" placeholder="Last name">
            </div>
            <div class="form-group">
                <label>Phone</label>
                <input type="tel" id="customerPhone" placeholder="Phone number">
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeCustomerModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Customer</button>
            </div>
        </form>
    `;
    showModal(modalContent);
}

window.createCustomer = async function(event) {
    event.preventDefault();
    
    const firstName = document.getElementById('customerFirstName').value;
    const lastName = document.getElementById('customerLastName').value;
    const phone = document.getElementById('customerPhone').value;

    if (!firstName && !lastName && !phone) {
        alert('Please provide at least one field (First Name, Last Name, or Phone)');
        return;
    }

    try {
        const response = await api.create('customers', {
            FirstName: firstName || null,
            LastName: lastName || null,
            Phone: phone || null
        });

        if (response.success) {
            alert('Customer created successfully!');
            closeCustomerModal();
            loadCustomersData();
        } else {
            alert(response.message || 'Failed to create customer');
        }
    } catch (error) {
        console.error('Error creating customer:', error);
        alert('Error creating customer: ' + (error.message || 'Unknown error'));
    }
}

window.editCustomer = async function(customerId) {
    try {
        const response = await api.getById('customers', customerId);
        if (response.success && response.data) {
            const customer = response.data;
            const modalContent = `
                <h2>Edit Customer</h2>
                <form id="editCustomerForm" onsubmit="updateCustomer(event, '${customerId}')">
                    <div class="form-group">
                        <label>First Name</label>
                        <input type="text" id="editCustomerFirstName" value="${customer.FirstName || ''}" placeholder="First name">
                    </div>
                    <div class="form-group">
                        <label>Last Name</label>
                        <input type="text" id="editCustomerLastName" value="${customer.LastName || ''}" placeholder="Last name">
                    </div>
                    <div class="form-group">
                        <label>Phone</label>
                        <input type="tel" id="editCustomerPhone" value="${customer.Phone || ''}" placeholder="Phone number">
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeCustomerModal()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Customer</button>
                    </div>
                </form>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error loading customer:', error);
        alert('Error loading customer data');
    }
}

window.updateCustomer = async function(event, customerId) {
    event.preventDefault();
    
    const firstName = document.getElementById('editCustomerFirstName').value;
    const lastName = document.getElementById('editCustomerLastName').value;
    const phone = document.getElementById('editCustomerPhone').value;

    try {
        const response = await api.update('customers', customerId, {
            FirstName: firstName || null,
            LastName: lastName || null,
            Phone: phone || null
        });

        if (response.success) {
            alert('Customer updated successfully!');
            closeCustomerModal();
            loadCustomersData();
        } else {
            alert(response.message || 'Failed to update customer');
        }
    } catch (error) {
        console.error('Error updating customer:', error);
        alert('Error updating customer: ' + (error.message || 'Unknown error'));
    }
}

window.deleteCustomer = async function(customerId) {
    if (!confirm('Are you sure you want to delete this customer? This will also delete all associated sales orders.')) {
        return;
    }

    try {
        const response = await api.delete('customers', customerId);
        if (response.success) {
            alert('Customer deleted successfully!');
            loadCustomersData();
        } else {
            alert(response.message || 'Failed to delete customer');
        }
    } catch (error) {
        console.error('Error deleting customer:', error);
        alert('Error deleting customer: ' + (error.message || 'Unknown error'));
    }
}

window.closeCustomerModal = function() {
    const modal = document.getElementById('modal');
    if (modal) modal.classList.remove('active');
}

