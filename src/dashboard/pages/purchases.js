// Purchases Management Page
let purchasesPageInitialized = false;

window.loadPurchasesPageContent = async function() {
    const page = document.getElementById('purchases-page');
    if (!page) {
        console.error('Purchases page element not found');
        return;
    }
    
    // Check if page HTML exists, if not, initialize it
    const existingTbody = document.getElementById('purchasesTableBody');
    if (!purchasesPageInitialized || !existingTbody) {
        page.innerHTML = `
            <div class="page-header">
                <h2>Purchase Orders Management</h2>
                <button class="btn btn-primary" onclick="showCreatePurchaseOrderModal()">
                    <i class="fas fa-plus"></i> New Purchase Order
                </button>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Date Range:</label>
                    <input type="date" id="purchasesStartDate" class="filter-input">
                    <span>to</span>
                    <input type="date" id="purchasesEndDate" class="filter-input">
                </div>
                <div class="filter-group">
                    <label>Supplier:</label>
                    <select id="purchasesSupplierFilter" class="filter-input">
                        <option value="">All Suppliers</option>
                    </select>
                </div>
                <button class="btn btn-secondary" onclick="filterPurchases()">
                    <i class="fas fa-filter"></i> Filter
                </button>
                <button class="btn btn-secondary" onclick="refreshPurchases()">
                    <i class="fas fa-sync"></i> Refresh
                </button>
            </div>

            <div class="table-card">
                <div class="table-header">
                    <h3>Purchase Orders</h3>
                    <div class="table-actions">
                        <span id="purchasesCount">0 orders</span>
                    </div>
                </div>
                <div class="table-container">
                    <table id="purchasesTable">
                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Supplier</th>
                                <th>Items</th>
                                <th>Total Amount</th>
                                <th>Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="purchasesTableBody">
                            <tr><td colspan="6" class="loading">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        purchasesPageInitialized = true;
    }

    // Always reload data when page is visited
    // Show loading state
    const tbody = document.getElementById('purchasesTableBody');
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">Loading...</td></tr>';
    }

    await loadPurchasesData();
    
    // Only load suppliers filter if the select element exists
    const supplierFilter = document.getElementById('purchasesSupplierFilter');
    if (supplierFilter && supplierFilter.children.length <= 1) {
        await loadSuppliersForFilter();
    }
}

async function loadPurchasesData() {
    try {
        const tbody = document.getElementById('purchasesTableBody');
        const countElement = document.getElementById('purchasesCount');
        
        if (!tbody) {
            console.error('Purchases table body not found');
            return;
        }

        const supplierId = document.getElementById('purchasesSupplierFilter')?.value || '';

        const params = {};
        if (supplierId) params.supplier_id = supplierId;

        const response = await api.getPurchaseOrders(params);
        
        if (response.success && response.data) {
            displayPurchasesTable(response.data);
            if (countElement) {
                countElement.textContent = `${response.data.length} orders`;
            }
        } else {
            tbody.innerHTML = '<tr><td colspan="6" class="loading">No purchase orders found</td></tr>';
            if (countElement) {
                countElement.textContent = '0 orders';
            }
        }
    } catch (error) {
        console.error('Error loading purchases:', error);
        const tbody = document.getElementById('purchasesTableBody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="6" class="loading" style="color: red;">Error loading purchase orders</td></tr>';
        }
    }
}

function displayPurchasesTable(orders) {
    const tbody = document.getElementById('purchasesTableBody');
    
    if (!tbody) {
        console.error('Purchases table body not found');
        return;
    }
    
    if (!orders || orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No purchase orders found</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(order => `
        <tr>
            <td><strong>${order.PurchaseOrderID.substring(0, 8)}...</strong></td>
            <td>${order.SupplierName || 'N/A'}</td>
            <td>${order.item_count || 0} items</td>
            <td><strong>${formatCurrency(order.TotalAmount || 0)}</strong></td>
            <td>${formatDate(order.OrderDate)}</td>
            <td>
                <button class="btn-icon" onclick="viewPurchaseOrder('${order.PurchaseOrderID}')" title="View">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn-icon" onclick="receivePurchaseOrder('${order.PurchaseOrderID}')" title="Receive" style="color: var(--success);">
                    <i class="fas fa-check-circle"></i>
                </button>
                <button class="btn-icon" onclick="deletePurchaseOrder('${order.PurchaseOrderID}')" title="Delete" style="color: var(--danger);">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

async function loadSuppliersForFilter() {
    try {
        const select = document.getElementById('purchasesSupplierFilter');
        if (!select) {
            return; // Element doesn't exist yet
        }

        // Clear existing options except "All Suppliers"
        while (select.children.length > 1) {
            select.removeChild(select.lastChild);
        }

        const response = await api.getSuppliers();
        if (response.success && response.data) {
            response.data.forEach(supplier => {
                const option = document.createElement('option');
                option.value = supplier.SupplierID;
                option.textContent = supplier.SupplierName;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading suppliers:', error);
    }
}

window.filterPurchases = function() {
    loadPurchasesData();
}

window.refreshPurchases = function() {
    loadPurchasesData();
}

window.viewPurchaseOrder = async function(orderId) {
    try {
        const response = await api.getPurchaseOrder(orderId);
        if (response.success && response.data) {
            const order = response.data;
            const modalContent = `
                <h2>Purchase Order Details</h2>
                <div class="order-details">
                    <div class="detail-row">
                        <strong>Order ID:</strong> ${order.PurchaseOrderID}
                    </div>
                    <div class="detail-row">
                        <strong>Supplier:</strong> ${order.SupplierName || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Date:</strong> ${formatDate(order.OrderDate)}
                    </div>
                    <div class="detail-row">
                        <strong>Total Amount:</strong> <span style="font-size: 1.2em; color: var(--primary);">${formatCurrency(order.TotalAmount || 0)}</span>
                    </div>
                    <h3 style="margin-top: 1.5rem;">Items</h3>
                    <table style="width: 100%; margin-top: 1rem;">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>SKU</th>
                                <th>Quantity</th>
                                <th>Unit Price</th>
                                <th>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(order.items || []).map(item => `
                                <tr>
                                    <td>${item.ItemName || 'Product'}</td>
                                    <td>${item.SKU || 'N/A'}</td>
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

window.showCreatePurchaseOrderModal = async function() {
    try {
        const [suppliersRes, productsRes] = await Promise.all([
            api.getSuppliers(),
            api.getProducts()
        ]);

        const suppliers = suppliersRes.success ? suppliersRes.data : [];
        const products = productsRes.success ? productsRes.data : [];

        const modalContent = `
            <h2>Create New Purchase Order</h2>
            <form id="createPurchaseOrderForm" onsubmit="createPurchaseOrder(event)">
                <div class="form-group">
                    <label>Supplier *</label>
                    <select id="purchaseSupplier" required>
                        <option value="">Select Supplier</option>
                        ${suppliers.map(s => `<option value="${s.SupplierID}">${s.SupplierName}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Order Date *</label>
                    <input type="date" id="purchaseOrderDate" value="${new Date().toISOString().split('T')[0]}" required>
                </div>
                <div class="form-group">
                    <label>Order Items *</label>
                    <div id="purchaseOrderItems">
                        <div class="order-item-row purchase-order-item-row">
                            <select class="purchase-item-product" required>
                                <option value="">Select Product</option>
                                ${products.map(p => `<option value="${p.ProductID}" data-cost="${p.Cost || 0}">${p.SKU || 'Product'} - ${p.ItemName || 'Product'} ${p.Variant ? `(${p.Variant})` : ''}</option>`).join('')}
                            </select>
                            <input type="number" class="purchase-item-quantity" placeholder="Qty" min="1" required>
                            <input type="number" class="purchase-item-price" placeholder="Unit Price" step="0.01" min="0" required>
                            <span class="purchase-item-total">$0.00</span>
                            <button type="button" class="btn-icon" onclick="removePurchaseOrderItem(this)">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    <button type="button" class="btn btn-secondary" onclick="addPurchaseOrderItem()" style="margin-top: 0.5rem;">
                        <i class="fas fa-plus"></i> Add Item
                    </button>
                    <div style="margin-top: 1rem; padding: 1rem; background: var(--bg); border-radius: 0.5rem;">
                        <strong>Total: <span id="purchaseOrderTotal">$0.00</span></strong>
                    </div>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Create Purchase Order</button>
                </div>
            </form>
        `;
        showModal(modalContent);
        setupPurchaseOrderItemListeners();
    } catch (error) {
        console.error('Error loading form data:', error);
        alert('Error loading form data');
    }
}

window.addPurchaseOrderItem = function() {
    const container = document.getElementById('purchaseOrderItems');
    const products = Array.from(document.querySelectorAll('.purchase-item-product option')).map(opt => ({
        value: opt.value,
        text: opt.text,
        cost: opt.dataset.cost
    })).filter(opt => opt.value);

    const newItem = document.createElement('div');
    newItem.className = 'order-item-row purchase-order-item-row';
    newItem.innerHTML = `
        <select class="purchase-item-product" required>
            <option value="">Select Product</option>
            ${products.map(p => `<option value="${p.value}" data-cost="${p.cost}">${p.text}</option>`).join('')}
        </select>
        <input type="number" class="purchase-item-quantity" placeholder="Qty" min="1" required>
        <input type="number" class="purchase-item-price" placeholder="Unit Price" step="0.01" min="0" required>
        <span class="purchase-item-total">$0.00</span>
        <button type="button" class="btn-icon" onclick="removePurchaseOrderItem(this)">
            <i class="fas fa-trash"></i>
        </button>
    `;
    container.appendChild(newItem);
    setupPurchaseOrderItemListeners();
}

window.removePurchaseOrderItem = function(btn) {
    btn.closest('.order-item-row').remove();
    updatePurchaseOrderTotal();
}

function setupPurchaseOrderItemListeners() {
    document.querySelectorAll('.purchase-item-product, .purchase-item-quantity, .purchase-item-price').forEach(el => {
        el.removeEventListener('change', handlePurchaseItemChange);
        el.removeEventListener('input', handlePurchaseItemChange);
        el.addEventListener('change', handlePurchaseItemChange);
        el.addEventListener('input', handlePurchaseItemChange);
    });
}

function handlePurchaseItemChange() {
    const row = this.closest('.order-item-row');
    const productSelect = row.querySelector('.purchase-item-product');
    const quantityInput = row.querySelector('.purchase-item-quantity');
    const priceInput = row.querySelector('.purchase-item-price');
    const totalSpan = row.querySelector('.purchase-item-total');
    
    // Auto-fill price from product cost if available
    if (this === productSelect && productSelect.value) {
        const cost = parseFloat(productSelect.selectedOptions[0]?.dataset.cost || 0);
        if (cost > 0 && (!priceInput.value || priceInput.value == 0)) {
            priceInput.value = cost.toFixed(2);
        }
    }
    
    updatePurchaseOrderTotal();
}

function updatePurchaseOrderTotal() {
    let total = 0;
    document.querySelectorAll('.order-item-row').forEach(row => {
        const quantityInput = row.querySelector('.purchase-item-quantity');
        const priceInput = row.querySelector('.purchase-item-price');
        const totalSpan = row.querySelector('.purchase-item-total');
        
        if (quantityInput && priceInput) {
            const quantity = parseFloat(quantityInput.value || 0);
            const price = parseFloat(priceInput.value || 0);
            const itemTotal = quantity * price;
            total += itemTotal;
            if (totalSpan) {
                totalSpan.textContent = formatCurrency(itemTotal);
            }
        }
    });
    const totalElement = document.getElementById('purchaseOrderTotal');
    if (totalElement) {
        totalElement.textContent = formatCurrency(total);
    }
}

window.createPurchaseOrder = async function(event) {
    event.preventDefault();
    
    const supplierId = document.getElementById('purchaseSupplier').value;
    const orderDate = document.getElementById('purchaseOrderDate').value;
    
    const items = [];
    document.querySelectorAll('.order-item-row').forEach(row => {
        const productId = row.querySelector('.purchase-item-product').value;
        const quantity = row.querySelector('.purchase-item-quantity').value;
        const price = row.querySelector('.purchase-item-price').value;
        if (productId && quantity && price) {
            items.push({
                ProductID: productId,
                Quantity: parseInt(quantity),
                UnitPrice: parseFloat(price)
            });
        }
    });

    if (items.length === 0) {
        alert('Please add at least one item to the order');
        return;
    }

    try {
        const response = await api.createPurchaseOrder({
            SupplierID: supplierId,
            OrderDate: orderDate,
            details: items
        });

        if (response.success) {
            alert('Purchase order created successfully!');
            closeModal();
            loadPurchasesData();
        } else {
            alert(response.message || 'Failed to create purchase order');
        }
    } catch (error) {
        console.error('Error creating purchase order:', error);
        alert('Error creating purchase order: ' + (error.message || 'Unknown error'));
    }
}

window.receivePurchaseOrder = async function(orderId) {
    try {
        // First, get branches for selection
        const branchesRes = await api.getBranches();
        if (!branchesRes.success || !branchesRes.data || branchesRes.data.length === 0) {
            alert('No branches available. Please create a branch first.');
            return;
        }

        const branches = branchesRes.data;
        
        // Show branch selection modal
        const branchOptions = branches.map(b => `<option value="${b.BranchID}">${b.BranchName}</option>`).join('');
        const modalContent = `
            <h2>Receive Purchase Order</h2>
            <p style="margin-bottom: 1rem;">Select the branch where these items will be received:</p>
            <form id="receivePurchaseOrderForm" onsubmit="confirmReceivePurchaseOrder(event, '${orderId}')">
                <div class="form-group">
                    <label>Branch *</label>
                    <select id="receiveBranch" required>
                        <option value="">Select Branch</option>
                        ${branchOptions}
                    </select>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Receive Order</button>
                </div>
            </form>
        `;
        showModal(modalContent);
    } catch (error) {
        console.error('Error loading branches:', error);
        alert('Error loading branches');
    }
}

window.confirmReceivePurchaseOrder = async function(event, orderId) {
    event.preventDefault();
    
    const branchId = document.getElementById('receiveBranch').value;
    if (!branchId) {
        alert('Please select a branch');
        return;
    }

    if (!confirm('Are you sure you want to receive this purchase order? This will update inventory for the selected branch.')) {
        return;
    }

    try {
        const response = await api.receivePurchaseOrder(orderId, branchId);

        if (response.success) {
            alert(`Purchase order received successfully! ${response.data.ItemsReceived || 0} items added to inventory.`);
            closeModal();
            loadPurchasesData();
        } else {
            alert(response.message || 'Failed to receive purchase order');
        }
    } catch (error) {
        console.error('Error receiving purchase order:', error);
        alert('Error receiving purchase order: ' + (error.message || 'Unknown error'));
    }
}

window.deletePurchaseOrder = async function(orderId) {
    if (!confirm('Are you sure you want to delete this purchase order? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await api.deletePurchaseOrder(orderId);

        if (response.success) {
            alert('Purchase order deleted successfully!');
            loadPurchasesData();
        } else {
            alert(response.message || 'Failed to delete purchase order');
        }
    } catch (error) {
        console.error('Error deleting purchase order:', error);
        alert('Error deleting purchase order: ' + (error.message || 'Unknown error'));
    }
}

