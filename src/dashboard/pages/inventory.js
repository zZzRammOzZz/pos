// Inventory Management Page
let inventoryPageInitialized = false;

window.loadInventoryPageContent = async function() {
    const page = document.getElementById('inventory-page');
    
    if (!inventoryPageInitialized) {
        page.innerHTML = `
            <div class="page-header">
                <h2>Inventory Management</h2>
                <button class="btn btn-primary" onclick="showAddInventoryModal()">
                    <i class="fas fa-plus"></i> Add Inventory
                </button>
            </div>

            <div class="stats-grid" style="margin-bottom: 2rem;">
                <div class="stat-card" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
                    <div class="stat-icon" style="background: rgba(255,255,255,0.2);">
                        <i class="fas fa-boxes"></i>
                    </div>
                    <div class="stat-info">
                        <h3 id="totalProductsCount">0</h3>
                        <p>Total Products</p>
                    </div>
                </div>
                <div class="stat-card" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white;">
                    <div class="stat-icon" style="background: rgba(255,255,255,0.2);">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <div class="stat-info">
                        <h3 id="inStockCount">0</h3>
                        <p>In Stock</p>
                    </div>
                </div>
                <div class="stat-card" style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white;">
                    <div class="stat-icon" style="background: rgba(255,255,255,0.2);">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                    <div class="stat-info">
                        <h3 id="lowStockCount">0</h3>
                        <p>Low Stock</p>
                    </div>
                </div>
                <div class="stat-card" style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white;">
                    <div class="stat-icon" style="background: rgba(255,255,255,0.2);">
                        <i class="fas fa-times-circle"></i>
                    </div>
                    <div class="stat-info">
                        <h3 id="outOfStockCount">0</h3>
                        <p>Out of Stock</p>
                    </div>
                </div>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Branch:</label>
                    <select id="inventoryBranchFilter" class="filter-input">
                        <option value="">All Branches</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>Product:</label>
                    <input type="text" id="inventoryProductSearch" class="filter-input" placeholder="Search products...">
                </div>
                <div class="filter-group">
                    <label>
                        <input type="checkbox" id="lowStockOnly" onchange="filterInventory()">
                        Show Low Stock Only
                    </label>
                </div>
                <button class="btn btn-secondary" onclick="filterInventory()">
                    <i class="fas fa-filter"></i> Filter
                </button>
                <button class="btn btn-secondary" onclick="refreshInventory()">
                    <i class="fas fa-sync"></i> Refresh
                </button>
            </div>

            <div class="table-card">
                <div class="table-header">
                    <h3>Inventory</h3>
                    <div class="table-actions">
                        <span id="inventoryCount">0 items</span>
                    </div>
                </div>
                <div class="table-container">
                    <table id="inventoryTable">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>SKU</th>
                                <th>Branch</th>
                                <th>Quantity</th>
                                <th>Status</th>
                                <th>Unit Price</th>
                                <th>Total Value</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="inventoryTableBody">
                            <tr><td colspan="8" class="loading">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        inventoryPageInitialized = true;
    }

    await loadInventoryData();
    await loadBranchesForInventoryFilter();
}

async function loadInventoryData() {
    try {
        const branchId = document.getElementById('inventoryBranchFilter')?.value || '';
        const lowStockOnly = document.getElementById('lowStockOnly')?.checked || false;
        const searchTerm = document.getElementById('inventoryProductSearch')?.value || '';

        const params = {};
        if (branchId) params.branch_id = branchId;
        if (lowStockOnly) params.low_stock = 'true';

        const response = await api.getInventory(params);
        
        if (response.success && response.data) {
            // Handle both formats: {summary: {...}, inventory: [...]} or just array
            let inventory = Array.isArray(response.data) ? response.data : (response.data.inventory || []);
            
            // Client-side search filtering
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                inventory = inventory.filter(inv => 
                    (inv.SKU && inv.SKU.toLowerCase().includes(search)) ||
                    (inv.ItemName && inv.ItemName.toLowerCase().includes(search)) ||
                    (inv.Variant && inv.Variant.toLowerCase().includes(search))
                );
            }
            
            displayInventoryTable(inventory);
            
            // Update stats
            if (response.data.summary) {
                updateInventoryStats(response.data.summary);
            } else {
                // Calculate stats from data
                const stats = {
                    total_items: inventory.length,
                    in_stock: inventory.filter(inv => inv.Quantity > 0).length,
                    low_stock: inventory.filter(inv => inv.Quantity > 0 && inv.Quantity < 10).length,
                    out_of_stock: inventory.filter(inv => inv.Quantity === 0).length
                };
                updateInventoryStats(stats);
            }
            
            document.getElementById('inventoryCount').textContent = `${inventory.length} items`;
        } else {
            document.getElementById('inventoryTableBody').innerHTML = 
                '<tr><td colspan="8" class="loading">No inventory records found</td></tr>';
            document.getElementById('inventoryCount').textContent = '0 items';
        }
    } catch (error) {
        console.error('Error loading inventory:', error);
        document.getElementById('inventoryTableBody').innerHTML = 
            '<tr><td colspan="8" class="loading" style="color: red;">Error loading inventory</td></tr>';
    }
}

function displayInventoryTable(inventory) {
    const tbody = document.getElementById('inventoryTableBody');
    
    if (!inventory || inventory.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="loading">No inventory records found</td></tr>';
        return;
    }

    tbody.innerHTML = inventory.map(inv => {
        const quantity = inv.Quantity || 0;
        const unitPrice = parseFloat(inv.UnitPrice || 0);
        const totalValue = quantity * unitPrice;
        const status = inv.StockStatus || (quantity === 0 ? 'Out of Stock' : quantity < 10 ? 'Low Stock' : 'In Stock');
        const statusClass = quantity === 0 ? 'danger' : quantity < 10 ? 'warning' : 'success';
        
        return `
            <tr>
                <td><strong>${inv.ItemName || 'Product'}</strong> ${inv.Variant ? `(${inv.Variant})` : ''}</td>
                <td>${inv.SKU || 'N/A'}</td>
                <td>${inv.BranchName || 'N/A'}</td>
                <td><strong style="font-size: 1.1em;">${quantity}</strong></td>
                <td><span class="badge badge-${statusClass}">${status}</span></td>
                <td>${formatCurrency(unitPrice)}</td>
                <td><strong>${formatCurrency(totalValue)}</strong></td>
                <td>
                    <button class="btn-icon" onclick="adjustInventory('${inv.InventoryID}', '${inv.ProductID}', '${inv.BranchID}', ${quantity})" title="Adjust">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="viewInventoryHistory('${inv.ProductID}', '${inv.BranchID}')" title="History">
                        <i class="fas fa-history"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function updateInventoryStats(summary) {
    document.getElementById('totalProductsCount').textContent = summary.total_items || 0;
    document.getElementById('inStockCount').textContent = summary.in_stock || 0;
    document.getElementById('lowStockCount').textContent = summary.low_stock || 0;
    document.getElementById('outOfStockCount').textContent = summary.out_of_stock || 0;
}

async function loadBranchesForInventoryFilter() {
    try {
        const response = await api.getBranches();
        if (response.success && response.data) {
            const select = document.getElementById('inventoryBranchFilter');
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

window.filterInventory = function() {
    loadInventoryData();
}

window.refreshInventory = function() {
    loadInventoryData();
}

window.showAddInventoryModal = async function() {
    try {
        const [productsRes, branchesRes] = await Promise.all([
            api.getProducts(),
            api.getBranches()
        ]);

        const products = productsRes.success ? productsRes.data : [];
        const branches = branchesRes.success ? branchesRes.data : [];

        const modalContent = `
            <h2>Add Inventory Record</h2>
            <form id="addInventoryForm" onsubmit="addInventory(event)">
                <div class="form-group">
                    <label>Product *</label>
                    <select id="inventoryProduct" required>
                        <option value="">Select Product</option>
                        ${products.map(p => `<option value="${p.ProductID}">${p.ItemName || 'Product'} ${p.Variant ? `(${p.Variant})` : ''} - ${p.SKU || 'N/A'}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Branch *</label>
                    <select id="inventoryBranch" required>
                        <option value="">Select Branch</option>
                        ${branches.map(b => `<option value="${b.BranchID}">${b.BranchName}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Initial Quantity *</label>
                    <input type="number" id="inventoryQuantity" min="0" value="0" required>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeInventoryModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Add Inventory</button>
                </div>
            </form>
        `;
        showModal(modalContent);
    } catch (error) {
        console.error('Error loading form data:', error);
        alert('Error loading form data');
    }
}

window.addInventory = async function(event) {
    event.preventDefault();
    
    const productId = document.getElementById('inventoryProduct').value;
    const branchId = document.getElementById('inventoryBranch').value;
    const quantity = parseInt(document.getElementById('inventoryQuantity').value);

    try {
        const response = await api.createInventory({
            ProductID: productId,
            BranchID: branchId,
            Quantity: quantity
        });

        if (response.success) {
            alert('Inventory record created successfully!');
            closeInventoryModal();
            loadInventoryData();
        } else {
            alert(response.message || 'Failed to create inventory record');
        }
    } catch (error) {
        console.error('Error creating inventory:', error);
        if (error.message && error.message.includes('already exists')) {
            alert('Inventory record already exists for this product and branch. Use Adjust to modify quantity.');
        } else {
            alert('Error creating inventory: ' + (error.message || 'Unknown error'));
        }
    }
}

window.adjustInventory = async function(inventoryId, productId, branchId, currentQuantity) {
    try {
        const [productRes, branchRes] = await Promise.all([
            api.getById('products', productId),
            api.getById('branches', branchId)
        ]);

        const product = productRes.success ? productRes.data : {};
        const branch = branchRes.success ? branchRes.data : {};

        const modalContent = `
            <h2>Adjust Inventory</h2>
            <div style="background: var(--bg); padding: 1rem; border-radius: 0.5rem; margin-bottom: 1.5rem;">
                <div><strong>Product:</strong> ${product.ItemName || 'Product'} ${product.Variant ? `(${product.Variant})` : ''}</div>
                <div><strong>Branch:</strong> ${branch.BranchName || 'N/A'}</div>
                <div><strong>Current Quantity:</strong> <span style="font-size: 1.2em; color: var(--primary);">${currentQuantity}</span></div>
            </div>
            <form id="adjustInventoryForm" onsubmit="updateInventoryQuantity(event, '${inventoryId}')">
                <div class="form-group">
                    <label>Adjustment Type</label>
                    <select id="adjustmentType" onchange="toggleAdjustmentInputs()">
                        <option value="set">Set Quantity (Absolute)</option>
                        <option value="adjust">Adjust Quantity (Add/Subtract)</option>
                    </select>
                </div>
                <div class="form-group" id="setQuantityGroup">
                    <label>New Quantity *</label>
                    <input type="number" id="newQuantity" min="0" value="${currentQuantity}" required>
                </div>
                <div class="form-group" id="adjustQuantityGroup" style="display: none;">
                    <label>Adjustment Amount *</label>
                    <input type="number" id="adjustmentAmount" value="0" required>
                    <small style="color: var(--text-light);">Positive to add, negative to subtract</small>
                </div>
                <div class="form-group">
                    <label>New Quantity Preview</label>
                    <div id="quantityPreview" style="padding: 0.75rem; background: var(--bg); border-radius: 0.5rem; font-size: 1.1em; font-weight: 600; color: var(--primary);">
                        ${currentQuantity}
                    </div>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeInventoryModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Update Inventory</button>
                </div>
            </form>
            <script>
                function toggleAdjustmentInputs() {
                    const type = document.getElementById('adjustmentType').value;
                    document.getElementById('setQuantityGroup').style.display = type === 'set' ? 'block' : 'none';
                    document.getElementById('adjustQuantityGroup').style.display = type === 'adjust' ? 'block' : 'none';
                    updateQuantityPreview();
                }
                function updateQuantityPreview() {
                    const type = document.getElementById('adjustmentType').value;
                    const current = ${currentQuantity};
                    let newQty = current;
                    if (type === 'set') {
                        newQty = parseInt(document.getElementById('newQuantity').value || current);
                    } else {
                        const adjustment = parseInt(document.getElementById('adjustmentAmount').value || 0);
                        newQty = current + adjustment;
                    }
                    document.getElementById('quantityPreview').textContent = newQty;
                    document.getElementById('quantityPreview').style.color = newQty < 0 ? 'var(--danger)' : (newQty < 10 ? 'var(--warning)' : 'var(--success)');
                }
                document.getElementById('newQuantity')?.addEventListener('input', updateQuantityPreview);
                document.getElementById('adjustmentAmount')?.addEventListener('input', updateQuantityPreview);
            </script>
        `;
        showModal(modalContent);
    } catch (error) {
        console.error('Error loading inventory data:', error);
        alert('Error loading inventory data');
    }
}

window.updateInventoryQuantity = async function(event, inventoryId) {
    event.preventDefault();
    
    const adjustmentType = document.getElementById('adjustmentType').value;
    let updateData = {};

    if (adjustmentType === 'set') {
        const newQuantity = parseInt(document.getElementById('newQuantity').value);
        updateData = { Quantity: newQuantity };
    } else {
        const adjustment = parseInt(document.getElementById('adjustmentAmount').value);
        updateData = { Adjustment: adjustment };
    }

    try {
        const response = await api.update('inventory', inventoryId, updateData);

        if (response.success) {
            alert('Inventory updated successfully!');
            closeInventoryModal();
            loadInventoryData();
        } else {
            alert(response.message || 'Failed to update inventory');
        }
    } catch (error) {
        console.error('Error updating inventory:', error);
        alert('Error updating inventory: ' + (error.message || 'Unknown error'));
    }
}

window.viewInventoryHistory = async function(productId, branchId) {
    // For now, just show current inventory info
    // In a full system, you'd track inventory changes in a history table
    try {
        const response = await api.getInventory({ product_id: productId, branch_id: branchId });
        if (response.success && response.data) {
            const inventory = Array.isArray(response.data) ? response.data[0] : (response.data.inventory?.[0] || response.data);
            if (inventory) {
                const modalContent = `
                    <h2>Inventory Details</h2>
                    <div class="order-details">
                        <div class="detail-row">
                            <strong>Product:</strong> ${inventory.ItemName || 'Product'} ${inventory.Variant ? `(${inventory.Variant})` : ''}
                        </div>
                        <div class="detail-row">
                            <strong>SKU:</strong> ${inventory.SKU || 'N/A'}
                        </div>
                        <div class="detail-row">
                            <strong>Branch:</strong> ${inventory.BranchName || 'N/A'}
                        </div>
                        <div class="detail-row">
                            <strong>Current Quantity:</strong> <span style="font-size: 1.2em; color: var(--primary);">${inventory.Quantity || 0}</span>
                        </div>
                        <div class="detail-row">
                            <strong>Unit Price:</strong> ${formatCurrency(inventory.UnitPrice || 0)}
                        </div>
                        <div class="detail-row">
                            <strong>Total Value:</strong> <span style="font-size: 1.1em; color: var(--success);">${formatCurrency((inventory.Quantity || 0) * (inventory.UnitPrice || 0))}</span>
                        </div>
                        <div class="detail-row">
                            <strong>Status:</strong> <span class="badge badge-${inventory.Quantity === 0 ? 'danger' : inventory.Quantity < 10 ? 'warning' : 'success'}">${inventory.StockStatus || 'N/A'}</span>
                        </div>
                    </div>
                    <div style="margin-top: 1.5rem; padding: 1rem; background: #fef3c7; border-radius: 0.5rem; font-size: 0.875rem;">
                        <strong>Note:</strong> Inventory history tracking can be added to track all stock movements.
                    </div>
                `;
                showModal(modalContent);
            }
        }
    } catch (error) {
        console.error('Error loading inventory history:', error);
        alert('Error loading inventory details');
    }
}

window.closeInventoryModal = function() {
    const modal = document.getElementById('modal');
    if (modal) modal.classList.remove('active');
}

