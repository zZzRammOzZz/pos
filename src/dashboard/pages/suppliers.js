// Suppliers Management Page
let suppliersPageInitialized = false;

window.loadSuppliersPageContent = async function() {
    const page = document.getElementById('suppliers-page');
    
    if (!suppliersPageInitialized) {
        page.innerHTML = `
            <div class="page-header">
                <h2>Suppliers Management</h2>
                <button class="btn btn-primary" onclick="showCreateSupplierModal()">
                    <i class="fas fa-plus"></i> New Supplier
                </button>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Search:</label>
                    <input type="text" id="suppliersSearch" class="filter-input" placeholder="Search by name or phone...">
                </div>
                <button class="btn btn-secondary" onclick="filterSuppliers()">
                    <i class="fas fa-filter"></i> Filter
                </button>
                <button class="btn btn-secondary" onclick="refreshSuppliers()">
                    <i class="fas fa-sync"></i> Refresh
                </button>
            </div>

            <div class="table-card">
                <div class="table-header">
                    <h3>Suppliers</h3>
                    <div class="table-actions">
                        <span id="suppliersCount">0 suppliers</span>
                    </div>
                </div>
                <div class="table-container">
                    <table id="suppliersTable">
                        <thead>
                            <tr>
                                <th>Supplier Name</th>
                                <th>Phone</th>
                                <th>Total Orders</th>
                                <th>Total Purchases</th>
                                <th>Last Order</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="suppliersTableBody">
                            <tr><td colspan="6" class="loading">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        suppliersPageInitialized = true;
    }

    await loadSuppliersData();
}

async function loadSuppliersData() {
    try {
        const searchTerm = document.getElementById('suppliersSearch')?.value || '';

        const response = await api.getSuppliers();
        
        if (response.success && response.data) {
            let suppliers = response.data;
            
            // Client-side search filtering
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                suppliers = suppliers.filter(supplier => 
                    (supplier.SupplierName && supplier.SupplierName.toLowerCase().includes(search)) ||
                    (supplier.Phone && supplier.Phone.includes(search))
                );
            }
            
            // Load purchase order statistics for each supplier
            await enrichSuppliersWithStats(suppliers);
            
            displaySuppliersTable(suppliers);
            document.getElementById('suppliersCount').textContent = `${suppliers.length} suppliers`;
        } else {
            document.getElementById('suppliersTableBody').innerHTML = 
                '<tr><td colspan="6" class="loading">No suppliers found</td></tr>';
            document.getElementById('suppliersCount').textContent = '0 suppliers';
        }
    } catch (error) {
        console.error('Error loading suppliers:', error);
        document.getElementById('suppliersTableBody').innerHTML = 
            '<tr><td colspan="6" class="loading" style="color: red;">Error loading suppliers</td></tr>';
    }
}

async function enrichSuppliersWithStats(suppliers) {
    // Load purchase orders for each supplier to get stats
    try {
        const ordersResponse = await api.getPurchaseOrders({});
        if (ordersResponse.success && ordersResponse.data) {
            const orders = ordersResponse.data;
            
            suppliers.forEach(supplier => {
                const supplierOrders = orders.filter(order => order.SupplierID === supplier.SupplierID);
                supplier.totalOrders = supplierOrders.length;
                supplier.totalPurchases = supplierOrders.reduce((sum, order) => sum + (parseFloat(order.TotalAmount) || 0), 0);
                supplier.lastOrder = supplierOrders.length > 0 
                    ? supplierOrders.sort((a, b) => new Date(b.OrderDate) - new Date(a.OrderDate))[0].OrderDate
                    : null;
            });
        }
    } catch (error) {
        console.error('Error loading supplier stats:', error);
        // Continue without stats
        suppliers.forEach(supplier => {
            supplier.totalOrders = 0;
            supplier.totalPurchases = 0;
            supplier.lastOrder = null;
        });
    }
}

function displaySuppliersTable(suppliers) {
    const tbody = document.getElementById('suppliersTableBody');
    
    if (!suppliers || suppliers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No suppliers found</td></tr>';
        return;
    }

    tbody.innerHTML = suppliers.map(supplier => `
        <tr>
            <td><strong>${supplier.SupplierName || 'N/A'}</strong></td>
            <td>${supplier.Phone || '-'}</td>
            <td>${supplier.totalOrders || 0}</td>
            <td><strong>${formatCurrency(supplier.totalPurchases || 0)}</strong></td>
            <td>${supplier.lastOrder ? formatDate(supplier.lastOrder) : 'Never'}</td>
            <td>
                <button class="btn-icon" onclick="viewSupplier('${supplier.SupplierID}')" title="View">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn-icon" onclick="editSupplier('${supplier.SupplierID}')" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon" onclick="deleteSupplier('${supplier.SupplierID}')" title="Delete" style="color: var(--danger);">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

window.filterSuppliers = function() {
    loadSuppliersData();
}

window.refreshSuppliers = function() {
    loadSuppliersData();
}

window.viewSupplier = async function(supplierId) {
    try {
        const [supplierRes, ordersRes] = await Promise.all([
            api.getSupplier(supplierId),
            api.getPurchaseOrders({ supplier_id: supplierId })
        ]);

        if (supplierRes.success && supplierRes.data) {
            const supplier = supplierRes.data;
            const orders = ordersRes.success ? ordersRes.data : [];
            
            const totalPurchases = orders.reduce((sum, order) => sum + (parseFloat(order.TotalAmount) || 0), 0);
            const averageOrder = orders.length > 0 ? totalPurchases / orders.length : 0;

            const modalContent = `
                <h2>Supplier Details</h2>
                <div class="order-details">
                    <div class="detail-row">
                        <strong>Supplier ID:</strong> ${supplier.SupplierID}
                    </div>
                    <div class="detail-row">
                        <strong>Name:</strong> ${supplier.SupplierName || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Phone:</strong> ${supplier.Phone || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Total Orders:</strong> ${orders.length}
                    </div>
                    <div class="detail-row">
                        <strong>Total Purchases:</strong> <span style="font-size: 1.2em; color: var(--primary);">${formatCurrency(totalPurchases)}</span>
                    </div>
                    <div class="detail-row">
                        <strong>Average Order Value:</strong> ${formatCurrency(averageOrder)}
                    </div>
                </div>

                ${orders.length > 0 ? `
                    <h3 style="margin-top: 1.5rem;">Purchase Order History</h3>
                    <div style="max-height: 400px; overflow-y: auto;">
                        <table style="width: 100%; margin-top: 1rem;">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Date</th>
                                    <th>Items</th>
                                    <th>Amount</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${orders.map(order => `
                                    <tr>
                                        <td>${order.PurchaseOrderID.substring(0, 8)}...</td>
                                        <td>${formatDate(order.OrderDate)}</td>
                                        <td>${order.item_count || 0} items</td>
                                        <td><strong>${formatCurrency(order.TotalAmount || 0)}</strong></td>
                                        <td>
                                            <button class="btn-icon" onclick="viewOrderFromSupplier('${order.PurchaseOrderID}')" title="View Order">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                ` : '<p style="margin-top: 1.5rem; color: var(--text-light);">No purchase orders yet</p>'}
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error viewing supplier:', error);
        alert('Error loading supplier details');
    }
}

window.viewOrderFromSupplier = async function(orderId) {
    // Reuse the viewPurchaseOrder function from purchases.js
    if (typeof viewPurchaseOrder === 'function') {
        viewPurchaseOrder(orderId);
    } else {
        // Fallback: load purchases page script and then view
        const script = document.createElement('script');
        script.src = 'pages/purchases.js';
        script.onload = () => {
            if (typeof viewPurchaseOrder === 'function') {
                viewPurchaseOrder(orderId);
            }
        };
        document.head.appendChild(script);
    }
}

window.showCreateSupplierModal = function() {
    const modalContent = `
        <h2>Create New Supplier</h2>
        <form id="createSupplierForm" onsubmit="createSupplier(event)">
            <div class="form-group">
                <label>Supplier Name *</label>
                <input type="text" id="supplierName" placeholder="Supplier name" required>
            </div>
            <div class="form-group">
                <label>Phone</label>
                <input type="tel" id="supplierPhone" placeholder="Phone number">
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeSupplierModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Supplier</button>
            </div>
        </form>
    `;
    showModal(modalContent);
}

window.createSupplier = async function(event) {
    event.preventDefault();
    
    const supplierName = document.getElementById('supplierName').value;
    const phone = document.getElementById('supplierPhone').value;

    if (!supplierName) {
        alert('Please provide a supplier name');
        return;
    }

    try {
        const response = await api.createSupplier({
            SupplierName: supplierName,
            Phone: phone || null
        });

        if (response.success) {
            alert('Supplier created successfully!');
            closeSupplierModal();
            loadSuppliersData();
        } else {
            alert(response.message || 'Failed to create supplier');
        }
    } catch (error) {
        console.error('Error creating supplier:', error);
        alert('Error creating supplier: ' + (error.message || 'Unknown error'));
    }
}

window.editSupplier = async function(supplierId) {
    try {
        const response = await api.getSupplier(supplierId);
        if (response.success && response.data) {
            const supplier = response.data;
            const modalContent = `
                <h2>Edit Supplier</h2>
                <form id="editSupplierForm" onsubmit="updateSupplier(event, '${supplierId}')">
                    <div class="form-group">
                        <label>Supplier Name *</label>
                        <input type="text" id="editSupplierName" value="${supplier.SupplierName || ''}" placeholder="Supplier name" required>
                    </div>
                    <div class="form-group">
                        <label>Phone</label>
                        <input type="tel" id="editSupplierPhone" value="${supplier.Phone || ''}" placeholder="Phone number">
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeSupplierModal()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Supplier</button>
                    </div>
                </form>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error loading supplier:', error);
        alert('Error loading supplier data');
    }
}

window.updateSupplier = async function(event, supplierId) {
    event.preventDefault();
    
    const supplierName = document.getElementById('editSupplierName').value;
    const phone = document.getElementById('editSupplierPhone').value;

    if (!supplierName) {
        alert('Please provide a supplier name');
        return;
    }

    try {
        const response = await api.updateSupplier(supplierId, {
            SupplierName: supplierName,
            Phone: phone || null
        });

        if (response.success) {
            alert('Supplier updated successfully!');
            closeSupplierModal();
            loadSuppliersData();
        } else {
            alert(response.message || 'Failed to update supplier');
        }
    } catch (error) {
        console.error('Error updating supplier:', error);
        alert('Error updating supplier: ' + (error.message || 'Unknown error'));
    }
}

window.deleteSupplier = async function(supplierId) {
    if (!confirm('Are you sure you want to delete this supplier? This will also delete all associated purchase orders.')) {
        return;
    }

    try {
        const response = await api.deleteSupplier(supplierId);
        if (response.success) {
            alert('Supplier deleted successfully!');
            loadSuppliersData();
        } else {
            alert(response.message || 'Failed to delete supplier');
        }
    } catch (error) {
        console.error('Error deleting supplier:', error);
        alert('Error deleting supplier: ' + (error.message || 'Unknown error'));
    }
}

window.closeSupplierModal = function() {
    const modal = document.getElementById('modal');
    if (modal) modal.classList.remove('active');
}

