// Payments Management Page
let paymentsPageInitialized = false;

window.loadPaymentsPageContent = async function() {
    const page = document.getElementById('payments-page');
    
    if (!paymentsPageInitialized) {
        page.innerHTML = `
            <div class="page-header">
                <h2>Payments Management</h2>
                <button class="btn btn-primary" onclick="showCreatePaymentModal()">
                    <i class="fas fa-plus"></i> New Payment
                </button>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Date Range:</label>
                    <input type="date" id="paymentsStartDate" class="filter-input">
                    <span>to</span>
                    <input type="date" id="paymentsEndDate" class="filter-input">
                    <button type="button" class="btn btn-secondary" onclick="clearDateFilter()" style="padding: 0.5rem 0.75rem; font-size: 0.75rem;">
                        <i class="fas fa-times"></i> Clear
                    </button>
                </div>
                <div class="filter-group">
                    <label>Payment Method:</label>
                    <select id="paymentsMethodFilter" class="filter-input">
                        <option value="">All Methods</option>
                        <option value="Cash">Cash</option>
                        <option value="Credit Card">Credit Card</option>
                        <option value="Debit Card">Debit Card</option>
                        <option value="Mobile Payment">Mobile Payment</option>
                        <option value="Check">Check</option>
                        <option value="Other">Other</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>Sales Order:</label>
                    <input type="text" id="paymentsOrderFilter" class="filter-input" placeholder="Order ID...">
                </div>
                <button class="btn btn-secondary" onclick="filterPayments()">
                    <i class="fas fa-filter"></i> Filter
                </button>
                <button class="btn btn-secondary" onclick="refreshPayments()">
                    <i class="fas fa-sync"></i> Refresh
                </button>
            </div>

            <div class="stats-grid" style="margin-bottom: 2rem;">
                <div class="stat-card">
                    <div class="stat-icon sales">
                        <i class="fas fa-dollar-sign"></i>
                    </div>
                    <div class="stat-info">
                        <h3 id="totalPayments">$0.00</h3>
                        <p>Total Payments</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon orders">
                        <i class="fas fa-credit-card"></i>
                    </div>
                    <div class="stat-info">
                        <h3 id="paymentsCount">0</h3>
                        <p>Payment Transactions</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon products">
                        <i class="fas fa-money-bill-wave"></i>
                    </div>
                    <div class="stat-info">
                        <h3 id="averagePayment">$0.00</h3>
                        <p>Average Payment</p>
                    </div>
                </div>
            </div>

            <div class="table-card">
                <div class="table-header">
                    <h3>Payment Transactions</h3>
                    <div class="table-actions">
                        <span id="paymentsTableCount">0 payments</span>
                    </div>
                </div>
                <div class="table-container">
                    <table id="paymentsTable">
                        <thead>
                            <tr>
                                <th>Payment ID</th>
                                <th>Sales Order</th>
                                <th>Customer</th>
                                <th>Amount</th>
                                <th>Method</th>
                                <th>Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="paymentsTableBody">
                            <tr><td colspan="7" class="loading">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        paymentsPageInitialized = true;
    }

    await loadPaymentsData();
}

async function loadPaymentsData() {
    try {
        const startDateInput = document.getElementById('paymentsStartDate');
        const endDateInput = document.getElementById('paymentsEndDate');
        const startDate = startDateInput?.value || '';
        const endDate = endDateInput?.value || '';
        const method = document.getElementById('paymentsMethodFilter')?.value || '';
        const orderId = document.getElementById('paymentsOrderFilter')?.value || '';

        const response = await api.getPayments();
        
        console.log('Payments API Response:', response);
        
        if (response.success && response.data) {
            let payments = response.data;
            
            console.log('Total payments received:', payments.length);
            
            // Filter by date range (only if both dates are provided)
            if (startDate && endDate) {
                const start = new Date(startDate);
                start.setHours(0, 0, 0, 0);
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                
                payments = payments.filter(p => {
                    if (!p.PaymentDate) return false;
                    const paymentDate = new Date(p.PaymentDate);
                    return paymentDate >= start && paymentDate <= end;
                });
                
                console.log('After date filter:', payments.length);
            }

            // Filter by method
            if (method) {
                payments = payments.filter(p => p.PaymentMethod === method);
                console.log('After method filter:', payments.length);
            }

            // Filter by order ID
            if (orderId) {
                payments = payments.filter(p => 
                    p.SalesOrderID && p.SalesOrderID.toLowerCase().includes(orderId.toLowerCase())
                );
                console.log('After order ID filter:', payments.length);
            }

            // Load sales orders to get customer info
            const salesOrdersRes = await api.getSalesOrders();
            const salesOrders = salesOrdersRes.success ? salesOrdersRes.data : [];
            const orderMap = {};
            salesOrders.forEach(order => {
                orderMap[order.SalesOrderID] = order;
            });

            console.log('Final payments to display:', payments.length);
            displayPaymentsTable(payments, orderMap);
            updatePaymentStats(payments);
            document.getElementById('paymentsTableCount').textContent = `${payments.length} payments`;
        } else {
            console.log('No payments data in response:', response);
            document.getElementById('paymentsTableBody').innerHTML = 
                '<tr><td colspan="7" class="loading">No payments found</td></tr>';
            document.getElementById('paymentsTableCount').textContent = '0 payments';
            // Reset stats
            document.getElementById('totalPayments').textContent = formatCurrency(0);
            document.getElementById('paymentsCount').textContent = '0';
            document.getElementById('averagePayment').textContent = formatCurrency(0);
        }
    } catch (error) {
        console.error('Error loading payments:', error);
        document.getElementById('paymentsTableBody').innerHTML = 
            '<tr><td colspan="7" class="loading" style="color: red;">Error loading payments: ' + error.message + '</td></tr>';
    }
}

function displayPaymentsTable(payments, orderMap) {
    const tbody = document.getElementById('paymentsTableBody');
    
    if (!payments || payments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="loading">No payments found</td></tr>';
        return;
    }

    tbody.innerHTML = payments.map(payment => {
        const order = orderMap[payment.SalesOrderID] || {};
        const customerName = order.CustomerFirstName || order.CustomerLastName 
            ? `${order.CustomerFirstName || ''} ${order.CustomerLastName || ''}`.trim()
            : 'N/A';
        
        return `
            <tr>
                <td><code style="font-size: 0.75rem;">${payment.PaymentID.substring(0, 8)}...</code></td>
                <td><code style="font-size: 0.75rem;">${payment.SalesOrderID ? payment.SalesOrderID.substring(0, 8) + '...' : 'N/A'}</code></td>
                <td>${customerName}</td>
                <td><strong style="color: var(--success);">${formatCurrency(payment.Amount || 0)}</strong></td>
                <td><span class="badge badge-info">${payment.PaymentMethod || 'N/A'}</span></td>
                <td>${formatDate(payment.PaymentDate)}</td>
                <td>
                    <button class="btn-icon" onclick="viewPayment('${payment.PaymentID}')" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon" onclick="editPayment('${payment.PaymentID}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="deletePayment('${payment.PaymentID}')" title="Delete" style="color: var(--danger);">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function updatePaymentStats(payments) {
    const total = payments.reduce((sum, p) => sum + parseFloat(p.Amount || 0), 0);
    const count = payments.length;
    const average = count > 0 ? total / count : 0;

    document.getElementById('totalPayments').textContent = formatCurrency(total);
    document.getElementById('paymentsCount').textContent = count;
    document.getElementById('averagePayment').textContent = formatCurrency(average);
}

window.filterPayments = function() {
    loadPaymentsData();
}

window.refreshPayments = function() {
    loadPaymentsData();
}

window.viewPayment = async function(paymentId) {
    try {
        const [paymentRes, salesOrdersRes] = await Promise.all([
            api.getPayment(paymentId),
            api.getSalesOrders()
        ]);

        if (paymentRes.success && paymentRes.data) {
            const payment = paymentRes.data;
            const salesOrders = salesOrdersRes.success ? salesOrdersRes.data : [];
            const order = salesOrders.find(o => o.SalesOrderID === payment.SalesOrderID) || {};

            const modalContent = `
                <h2>Payment Details</h2>
                <div class="order-details">
                    <div class="detail-row">
                        <strong>Payment ID:</strong> <code>${payment.PaymentID}</code>
                    </div>
                    <div class="detail-row">
                        <strong>Sales Order:</strong> ${payment.SalesOrderID ? `<code>${payment.SalesOrderID}</code>` : 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Customer:</strong> ${order.CustomerFirstName || order.CustomerLastName 
                            ? `${order.CustomerFirstName || ''} ${order.CustomerLastName || ''}`.trim()
                            : 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Amount:</strong> <span style="font-size: 1.2em; color: var(--success); font-weight: 700;">${formatCurrency(payment.Amount || 0)}</span>
                    </div>
                    <div class="detail-row">
                        <strong>Payment Method:</strong> <span class="badge badge-info">${payment.PaymentMethod || 'N/A'}</span>
                    </div>
                    <div class="detail-row">
                        <strong>Payment Date:</strong> ${formatDate(payment.PaymentDate)}
                    </div>
                    ${order.TotalAmount ? `
                        <div class="detail-row">
                            <strong>Order Total:</strong> ${formatCurrency(order.TotalAmount)}
                        </div>
                    ` : ''}
                </div>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error viewing payment:', error);
        alert('Error loading payment details');
    }
}

window.showCreatePaymentModal = async function() {
    try {
        const salesOrdersRes = await api.getSalesOrders();
        const salesOrders = salesOrdersRes.success ? salesOrdersRes.data : [];

        const modalContent = `
            <h2>Create Payment</h2>
            <form id="createPaymentForm" onsubmit="createPayment(event)">
                <div class="form-group">
                    <label>Sales Order *</label>
                    <select id="paymentSalesOrder" required>
                        <option value="">Select Sales Order</option>
                        ${salesOrders.map(order => `
                            <option value="${order.SalesOrderID}" data-amount="${order.TotalAmount || 0}">
                                ${order.SalesOrderID.substring(0, 8)}... - ${order.CustomerFirstName || ''} ${order.CustomerLastName || ''} - ${formatCurrency(order.TotalAmount || 0)}
                            </option>
                        `).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Amount *</label>
                    <input type="number" id="paymentAmount" step="0.01" min="0.01" required placeholder="0.00">
                    <small style="color: var(--text-light);">Order total: <span id="orderTotal">$0.00</span></small>
                </div>
                <div class="form-group">
                    <label>Payment Method *</label>
                    <select id="paymentMethod" required>
                        <option value="">Select Method</option>
                        <option value="Cash">Cash</option>
                        <option value="Credit Card">Credit Card</option>
                        <option value="Debit Card">Debit Card</option>
                        <option value="Mobile Payment">Mobile Payment</option>
                        <option value="Check">Check</option>
                        <option value="Other">Other</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Payment Date</label>
                    <input type="datetime-local" id="paymentDate" value="${new Date().toISOString().slice(0, 16)}">
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Create Payment</button>
                </div>
            </form>
        `;
        showModal(modalContent);

        // Update amount when order is selected
        document.getElementById('paymentSalesOrder').addEventListener('change', function() {
            const selected = this.options[this.selectedIndex];
            const amount = selected.dataset.amount || 0;
            document.getElementById('paymentAmount').value = parseFloat(amount).toFixed(2);
            document.getElementById('orderTotal').textContent = formatCurrency(amount);
        });
    } catch (error) {
        console.error('Error loading sales orders:', error);
        alert('Error loading sales orders');
    }
}

window.createPayment = async function(event) {
    event.preventDefault();
    
    const salesOrderId = document.getElementById('paymentSalesOrder').value;
    const amount = parseFloat(document.getElementById('paymentAmount').value);
    const method = document.getElementById('paymentMethod').value;
    const dateInput = document.getElementById('paymentDate').value;

    // Format date properly for MySQL
    let paymentDate = null;
    if (dateInput) {
        const date = new Date(dateInput);
        // Format as YYYY-MM-DD HH:MM:SS for MySQL
        paymentDate = date.toISOString().slice(0, 19).replace('T', ' ');
    }

    try {
        const response = await api.createPayment({
            SalesOrderID: salesOrderId,
            Amount: amount,
            PaymentMethod: method,
            PaymentDate: paymentDate || new Date().toISOString().slice(0, 19).replace('T', ' ')
        });

        if (response.success) {
            alert('Payment created successfully!');
            closeModal();
            // Reload payments data after a short delay to ensure database is updated
            setTimeout(() => {
                loadPaymentsData();
            }, 500);
        } else {
            alert(response.message || 'Failed to create payment');
        }
    } catch (error) {
        console.error('Error creating payment:', error);
        alert('Error creating payment: ' + (error.message || 'Unknown error'));
    }
}

window.editPayment = async function(paymentId) {
    try {
        const [paymentRes, salesOrdersRes] = await Promise.all([
            api.getPayment(paymentId),
            api.getSalesOrders()
        ]);

        if (paymentRes.success && paymentRes.data) {
            const payment = paymentRes.data;
            const salesOrders = salesOrdersRes.success ? salesOrdersRes.data : [];
            
            const paymentDate = new Date(payment.PaymentDate);
            const localDate = new Date(paymentDate.getTime() - paymentDate.getTimezoneOffset() * 60000)
                .toISOString().slice(0, 16);

            const modalContent = `
                <h2>Edit Payment</h2>
                <form id="editPaymentForm" onsubmit="updatePayment(event, '${paymentId}')">
                    <div class="form-group">
                        <label>Sales Order *</label>
                        <select id="editPaymentSalesOrder" required>
                            ${salesOrders.map(order => `
                                <option value="${order.SalesOrderID}" ${order.SalesOrderID === payment.SalesOrderID ? 'selected' : ''}>
                                    ${order.SalesOrderID.substring(0, 8)}... - ${order.CustomerFirstName || ''} ${order.CustomerLastName || ''} - ${formatCurrency(order.TotalAmount || 0)}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Amount *</label>
                        <input type="number" id="editPaymentAmount" value="${payment.Amount}" step="0.01" min="0.01" required>
                    </div>
                    <div class="form-group">
                        <label>Payment Method *</label>
                        <select id="editPaymentMethod" required>
                            <option value="Cash" ${payment.PaymentMethod === 'Cash' ? 'selected' : ''}>Cash</option>
                            <option value="Credit Card" ${payment.PaymentMethod === 'Credit Card' ? 'selected' : ''}>Credit Card</option>
                            <option value="Debit Card" ${payment.PaymentMethod === 'Debit Card' ? 'selected' : ''}>Debit Card</option>
                            <option value="Mobile Payment" ${payment.PaymentMethod === 'Mobile Payment' ? 'selected' : ''}>Mobile Payment</option>
                            <option value="Check" ${payment.PaymentMethod === 'Check' ? 'selected' : ''}>Check</option>
                            <option value="Other" ${payment.PaymentMethod === 'Other' ? 'selected' : ''}>Other</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Payment Date</label>
                        <input type="datetime-local" id="editPaymentDate" value="${localDate}">
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Payment</button>
                    </div>
                </form>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error loading payment:', error);
        alert('Error loading payment data');
    }
}

window.updatePayment = async function(event, paymentId) {
    event.preventDefault();
    
    const salesOrderId = document.getElementById('editPaymentSalesOrder').value;
    const amount = parseFloat(document.getElementById('editPaymentAmount').value);
    const method = document.getElementById('editPaymentMethod').value;
    const dateInput = document.getElementById('editPaymentDate').value;

    // Format date properly for MySQL
    let paymentDate = null;
    if (dateInput) {
        const date = new Date(dateInput);
        // Format as YYYY-MM-DD HH:MM:SS for MySQL
        paymentDate = date.toISOString().slice(0, 19).replace('T', ' ');
    }

    try {
        const response = await api.updatePayment(paymentId, {
            SalesOrderID: salesOrderId,
            Amount: amount,
            PaymentMethod: method,
            PaymentDate: paymentDate || new Date().toISOString().slice(0, 19).replace('T', ' ')
        });

        if (response.success) {
            alert('Payment updated successfully!');
            closeModal();
            loadPaymentsData();
        } else {
            alert(response.message || 'Failed to update payment');
        }
    } catch (error) {
        console.error('Error updating payment:', error);
        alert('Error updating payment: ' + (error.message || 'Unknown error'));
    }
}

window.deletePayment = async function(paymentId) {
    if (!confirm('Are you sure you want to delete this payment?')) {
        return;
    }

    try {
        const response = await api.deletePayment(paymentId);
        if (response.success) {
            alert('Payment deleted successfully!');
            loadPaymentsData();
        } else {
            alert(response.message || 'Failed to delete payment');
        }
    } catch (error) {
        console.error('Error deleting payment:', error);
        alert('Error deleting payment: ' + (error.message || 'Unknown error'));
    }
}

window.closeModal = function() {
    const modal = document.getElementById('modal');
    if (modal) modal.classList.remove('active');
}

window.clearDateFilter = function() {
    document.getElementById('paymentsStartDate').value = '';
    document.getElementById('paymentsEndDate').value = '';
    loadPaymentsData();
}

