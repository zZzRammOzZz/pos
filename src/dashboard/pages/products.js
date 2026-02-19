// Products Management Page
let productsPageInitialized = false;

window.loadProductsPageContent = async function() {
    const page = document.getElementById('products-page');
    
    if (!productsPageInitialized) {
        page.innerHTML = `
            <div class="page-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <h2>Products Management</h2>
                <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
                    <button class="btn btn-secondary" onclick="showCreateCategoryModal()" title="Create Category" style="white-space: nowrap;">
                        <i class="fas fa-folder-plus"></i> New Category
                    </button>
                    <button class="btn btn-secondary" onclick="showCreateGroupModal()" title="Create Group" style="white-space: nowrap;">
                        <i class="fas fa-layer-group"></i> New Group
                    </button>
                    <button class="btn btn-primary" onclick="showCreateProductModal()" style="white-space: nowrap;">
                        <i class="fas fa-plus"></i> New Product
                    </button>
                </div>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Branch:</label>
                    <select id="productsBranchFilter" class="filter-input">
                        <option value="">All Branches</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>Search:</label>
                    <input type="text" id="productsSearch" class="filter-input" placeholder="Search products...">
                </div>
                <button class="btn btn-secondary" onclick="filterProducts()">
                    <i class="fas fa-filter"></i> Filter
                </button>
                <button class="btn btn-secondary" onclick="refreshProducts()">
                    <i class="fas fa-sync"></i> Refresh
                </button>
                <div style="margin-left: auto; display: flex; gap: 0.5rem;">
                    <button class="btn btn-secondary" onclick="showCreateCategoryModal()" title="Create Category" style="white-space: nowrap;">
                        <i class="fas fa-folder-plus"></i> New Category
                    </button>
                    <button class="btn btn-secondary" onclick="showCreateGroupModal()" title="Create Group" style="white-space: nowrap;">
                        <i class="fas fa-layer-group"></i> New Group
                    </button>
                </div>
            </div>

            <div class="table-card">
                <div class="table-header">
                    <h3>Products</h3>
                    <div class="table-actions">
                        <span id="productsCount">0 products</span>
                    </div>
                </div>
                <div class="table-container">
                    <table id="productsTable">
                        <thead>
                            <tr>
                                <th>SKU</th>
                                <th>Product Name</th>
                                <th>Variant</th>
                                <th>Price</th>
                                <th>Cost</th>
                                <th>Stock</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="productsTableBody">
                            <tr><td colspan="8" class="loading">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        productsPageInitialized = true;
    }

    await loadProductsData();
    await loadBranchesForProductsFilter();
}

async function loadProductsData() {
    try {
        const branchId = document.getElementById('productsBranchFilter')?.value || '';
        const searchTerm = document.getElementById('productsSearch')?.value || '';

        const params = {};
        if (branchId) params.branch_id = branchId;

        const response = await api.getProducts(params);
        
        if (response.success && response.data) {
            let products = response.data;
            
            // Client-side search filtering
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                products = products.filter(p => 
                    (p.SKU && p.SKU.toLowerCase().includes(search)) ||
                    (p.ItemName && p.ItemName.toLowerCase().includes(search)) ||
                    (p.Variant && p.Variant.toLowerCase().includes(search))
                );
            }
            
            displayProductsTable(products);
            document.getElementById('productsCount').textContent = `${products.length} products`;
        } else {
            document.getElementById('productsTableBody').innerHTML = 
                '<tr><td colspan="8" class="loading">No products found</td></tr>';
            document.getElementById('productsCount').textContent = '0 products';
        }
    } catch (error) {
        console.error('Error loading products:', error);
        document.getElementById('productsTableBody').innerHTML = 
            '<tr><td colspan="8" class="loading" style="color: red;">Error loading products</td></tr>';
    }
}

function displayProductsTable(products) {
    const tbody = document.getElementById('productsTableBody');
    
    if (!products || products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="loading">No products found</td></tr>';
        return;
    }

    tbody.innerHTML = products.map(product => {
        const stockQty = product.StockQuantity !== undefined ? product.StockQuantity : (product.inventory?.[0]?.Quantity || 0);
        const stockStatus = product.StockStatus || (stockQty === 0 ? 'Out of Stock' : stockQty < 10 ? 'Low Stock' : 'In Stock');
        const statusClass = stockQty === 0 ? 'danger' : stockQty < 10 ? 'warning' : 'success';
        
        return `
            <tr>
                <td><strong>${product.SKU || 'N/A'}</strong></td>
                <td>${product.ItemName || 'Product'}</td>
                <td>${product.Variant || '-'}</td>
                <td>${formatCurrency(product.UnitPrice || 0)}</td>
                <td>${formatCurrency(product.Cost || 0)}</td>
                <td>${stockQty}</td>
                <td><span class="badge badge-${statusClass}">${stockStatus}</span></td>
                <td>
                    <button class="btn-icon" onclick="viewProduct('${product.ProductID}')" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon" onclick="editProduct('${product.ProductID}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="deleteProduct('${product.ProductID}')" title="Delete" style="color: var(--danger);">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function loadBranchesForProductsFilter() {
    try {
        const response = await api.getBranches();
        if (response.success && response.data) {
            const select = document.getElementById('productsBranchFilter');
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

window.filterProducts = function() {
    loadProductsData();
}

window.refreshProducts = function() {
    loadProductsData();
}

window.viewProduct = async function(productId) {
    try {
        const response = await api.getById('products', productId);
        if (response.success && response.data) {
            const product = response.data;
            const modalContent = `
                <h2>Product Details</h2>
                <div class="order-details">
                    <div class="detail-row">
                        <strong>Product ID:</strong> ${product.ProductID}
                    </div>
                    <div class="detail-row">
                        <strong>SKU:</strong> ${product.SKU || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Name:</strong> ${product.ItemName || 'Product'}
                    </div>
                    <div class="detail-row">
                        <strong>Variant:</strong> ${product.Variant || '-'}
                    </div>
                    <div class="detail-row">
                        <strong>Unit Price:</strong> ${formatCurrency(product.UnitPrice || 0)}
                    </div>
                    <div class="detail-row">
                        <strong>Cost:</strong> ${formatCurrency(product.Cost || 0)}
                    </div>
                    <div class="detail-row">
                        <strong>Category:</strong> ${product.CategoryName || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Group:</strong> ${product.GroupName || 'N/A'}
                    </div>
                    <h3 style="margin-top: 1.5rem;">Inventory by Branch</h3>
                    <table style="width: 100%; margin-top: 1rem;">
                        <thead>
                            <tr>
                                <th>Branch</th>
                                <th>Quantity</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(product.inventory || []).length > 0 ? 
                                product.inventory.map(inv => {
                                    const status = inv.Quantity === 0 ? 'Out of Stock' : inv.Quantity < 10 ? 'Low Stock' : 'In Stock';
                                    const statusClass = inv.Quantity === 0 ? 'danger' : inv.Quantity < 10 ? 'warning' : 'success';
                                    return `
                                        <tr>
                                            <td>${inv.BranchName || 'N/A'}</td>
                                            <td>${inv.Quantity}</td>
                                            <td><span class="badge badge-${statusClass}">${status}</span></td>
                                        </tr>
                                    `;
                                }).join('') : 
                                '<tr><td colspan="3">No inventory records</td></tr>'
                            }
                        </tbody>
                    </table>
                </div>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error viewing product:', error);
        alert('Error loading product details');
    }
}

window.showCreateProductModal = async function() {
    try {
        // Load categories, groups, and sales items
        const [categoriesRes, groupsRes, salesItemsRes] = await Promise.all([
            api.getAll('categories'),
            api.getAll('groups'),
            api.getAll('sales-items')
        ]);

        const categories = categoriesRes.success ? categoriesRes.data : [];
        const groups = groupsRes.success ? groupsRes.data : [];
        const salesItems = salesItemsRes.success ? salesItemsRes.data : [];

        const modalContent = `
            <h2>Create New Product</h2>
            <div style="background: #e0f2fe; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1.5rem; font-size: 0.875rem;">
                <strong>💡 Tip:</strong> A Sales Item is the base product (e.g., "iPhone 15"). 
                A Product is a variant of that item (e.g., "iPhone 15 Pro 256GB Blue").
            </div>
            <form id="createProductForm" onsubmit="createProduct(event)">
                <div class="form-group">
                    <label>Base Item (Sales Item) *</label>
                    <div style="display: flex; gap: 0.5rem; align-items: flex-start;">
                        <select id="productSalesItem" required style="flex: 1;">
                            <option value="">Select or create base item</option>
                            ${salesItems.map(item => `<option value="${item.SalesItemID}">${item.ItemName}</option>`).join('')}
                        </select>
                        <button type="button" class="btn btn-secondary" onclick="showCreateSalesItemModal(false)" style="white-space: nowrap; margin-top: 0;">
                            <i class="fas fa-plus"></i> New
                        </button>
                    </div>
                    <small style="color: var(--text-light); display: block; margin-top: 0.25rem;">The base product name (e.g., "MacBook Pro")</small>
                </div>
                <div class="form-group">
                    <label>Product Name / Variant *</label>
                    <input type="text" id="productVariant" placeholder="e.g., 13-inch 256GB, Blue, Large" required>
                    <small style="color: var(--text-light);">The specific variant details (size, color, etc.)</small>
                </div>
                <div class="form-group">
                    <label>SKU</label>
                    <input type="text" id="productSKU" placeholder="Unique product code (optional)">
                    <small style="color: var(--text-light);">Leave empty to auto-generate</small>
                </div>
                <div class="form-group">
                    <label>Unit Price *</label>
                    <input type="number" id="productUnitPrice" step="0.01" min="0" required placeholder="0.00">
                </div>
                <div class="form-group">
                    <label>Cost</label>
                    <input type="number" id="productCost" step="0.01" min="0" placeholder="0.00">
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeProductModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Create Product</button>
                </div>
            </form>
        `;
        showModal(modalContent);
    } catch (error) {
        console.error('Error loading form data:', error);
        alert('Error loading form data');
    }
}

window.createProduct = async function(event) {
    event.preventDefault();
    
    const salesItemId = document.getElementById('productSalesItem').value;
    const sku = document.getElementById('productSKU').value;
    const variant = document.getElementById('productVariant').value;
    const unitPrice = document.getElementById('productUnitPrice').value;
    const cost = document.getElementById('productCost').value;

    try {
        const response = await api.create('products', {
            SalesItemID: salesItemId,
            SKU: sku || null,
            Variant: variant || null,
            UnitPrice: parseFloat(unitPrice) || null,
            Cost: cost ? parseFloat(cost) : null
        });

        if (response.success) {
            alert('Product created successfully!');
            closeProductModal();
            loadProductsData();
        } else {
            alert(response.message || 'Failed to create product');
        }
    } catch (error) {
        console.error('Error creating product:', error);
        alert('Error creating product: ' + (error.message || 'Unknown error'));
    }
}

window.editProduct = async function(productId) {
    try {
        const [productRes, salesItemsRes] = await Promise.all([
            api.getById('products', productId),
            api.getAll('sales-items')
        ]);

        if (!productRes.success || !productRes.data) {
            alert('Product not found');
            return;
        }

        const product = productRes.data;
        const salesItems = salesItemsRes.success ? salesItemsRes.data : [];

        const modalContent = `
            <h2>Edit Product</h2>
            <form id="editProductForm" onsubmit="updateProduct(event, '${productId}')">
                <div class="form-group">
                    <label>Sales Item *</label>
                    <select id="editProductSalesItem" required>
                        <option value="">Select Sales Item</option>
                        ${salesItems.map(item => 
                            `<option value="${item.SalesItemID}" ${item.SalesItemID === product.SalesItemID ? 'selected' : ''}>${item.ItemName}</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>SKU</label>
                    <input type="text" id="editProductSKU" value="${product.SKU || ''}" placeholder="Product SKU">
                </div>
                <div class="form-group">
                    <label>Variant</label>
                    <input type="text" id="editProductVariant" value="${product.Variant || ''}" placeholder="e.g., Size, Color">
                </div>
                <div class="form-group">
                    <label>Unit Price *</label>
                    <input type="number" id="editProductUnitPrice" step="0.01" min="0" value="${product.UnitPrice || 0}" required>
                </div>
                <div class="form-group">
                    <label>Cost</label>
                    <input type="number" id="editProductCost" step="0.01" min="0" value="${product.Cost || 0}">
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeProductModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Update Product</button>
                </div>
            </form>
        `;
        showModal(modalContent);
    } catch (error) {
        console.error('Error loading product:', error);
        alert('Error loading product data');
    }
}

window.updateProduct = async function(event, productId) {
    event.preventDefault();
    
    const salesItemId = document.getElementById('editProductSalesItem').value;
    const sku = document.getElementById('editProductSKU').value;
    const variant = document.getElementById('editProductVariant').value;
    const unitPrice = document.getElementById('editProductUnitPrice').value;
    const cost = document.getElementById('editProductCost').value;

    try {
        const response = await api.update('products', productId, {
            SalesItemID: salesItemId,
            SKU: sku || null,
            Variant: variant || null,
            UnitPrice: parseFloat(unitPrice) || null,
            Cost: cost ? parseFloat(cost) : null
        });

        if (response.success) {
            alert('Product updated successfully!');
            closeProductModal();
            loadProductsData();
        } else {
            alert(response.message || 'Failed to update product');
        }
    } catch (error) {
        console.error('Error updating product:', error);
        alert('Error updating product: ' + (error.message || 'Unknown error'));
    }
}

window.deleteProduct = async function(productId) {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await api.delete('products', productId);
        if (response.success) {
            alert('Product deleted successfully!');
            loadProductsData();
        } else {
            alert(response.message || 'Failed to delete product');
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        alert('Error deleting product: ' + (error.message || 'Unknown error'));
    }
}

window.loadGroupsForCategory = async function() {
    const categoryId = document.getElementById('salesItemCategory')?.value;
    const groupSelect = document.getElementById('salesItemGroup');
    
    if (!categoryId || !groupSelect) return;
    
    try {
        const response = await api.getAll('groups', { category_id: categoryId });
        if (response.success && response.data) {
            groupSelect.innerHTML = '<option value="">Select Group</option>';
            response.data.forEach(group => {
                const option = document.createElement('option');
                option.value = group.GroupID;
                option.textContent = group.GroupName;
                groupSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading groups:', error);
    }
}

window.loadGroupsForCategoryEdit = async function(salesItemId) {
    const categoryId = document.getElementById('editSalesItemCategory')?.value;
    const groupSelect = document.getElementById('editSalesItemGroup');
    
    if (!categoryId || !groupSelect) return;
    
    try {
        const response = await api.getAll('groups', { category_id: categoryId });
        if (response.success && response.data) {
            groupSelect.innerHTML = '<option value="">Select Group</option>';
            response.data.forEach(group => {
                const option = document.createElement('option');
                option.value = group.GroupID;
                option.textContent = group.GroupName;
                groupSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading groups:', error);
    }
}

// Helper function to show category modal from edit sales item form
window.showCreateCategoryModalFromEditSalesItem = async function(salesItemId) {
    const refreshCallback = `editSalesItem('${salesItemId}')`;
    await showCreateCategoryModal(refreshCallback);
}

// Helper function to show group modal from edit sales item form
window.showCreateGroupModalFromEditSalesItem = async function(salesItemId) {
    const refreshCallback = `editSalesItem('${salesItemId}')`;
    await showCreateGroupModal(refreshCallback);
}

window.createSalesItem = async function(event, fromProductForm = false) {
    event.preventDefault();
    
    const groupId = document.getElementById('salesItemGroup').value;
    const itemName = document.getElementById('salesItemName').value;
    const description = document.getElementById('salesItemDescription').value;

    try {
        const response = await api.createSalesItem({
            GroupID: groupId,
            ItemName: itemName,
            Description: description || null
        });

        if (response.success) {
            if (fromProductForm) {
                // Reload the product form with new sales item
                closeProductModal();
                showCreateProductModal();
            } else {
                alert('Base item created successfully!');
                closeProductModal();
                closeProductModal();
            }
        } else {
            alert(response.message || 'Failed to create base item');
        }
    } catch (error) {
        console.error('Error creating sales item:', error);
        alert('Error creating base item: ' + (error.message || 'Unknown error'));
    }
}


// Category Management
window.showCreateCategoryModal = async function(refreshCallback = null) {
    // Store the refresh callback in a global variable so it can be accessed
    if (refreshCallback) {
        window._categoryRefreshCallback = refreshCallback;
    } else {
        window._categoryRefreshCallback = null;
    }
    
    const refreshAction = refreshCallback ? 'createCategoryWithRefresh(event)' : 'createCategory(event)';
    const modalContent = `
        <h2>Create Category</h2>
        <form id="createCategoryForm" onsubmit="${refreshAction}">
            <div class="form-group">
                <label>Category Name *</label>
                <input type="text" id="categoryName" required placeholder="e.g., Electronics, Clothing">
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeProductModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Category</button>
            </div>
        </form>
    `;
    showModal(modalContent);
}

// Wrapper function to handle refresh callback
window.createCategoryWithRefresh = async function(event) {
    const callback = window._categoryRefreshCallback;
    await createCategory(event, callback);
}

// Helper function to show category modal from sales item form
window.showCreateCategoryModalFromSalesItem = async function(fromProductForm = false) {
    const refreshCallback = `showCreateSalesItemModal(${fromProductForm})`;
    await showCreateCategoryModal(refreshCallback);
}

// Helper function to show category modal from group form
window.showCreateCategoryModalFromGroup = async function() {
    const refreshCallback = 'showCreateGroupModal()';
    await showCreateCategoryModal(refreshCallback);
}

window.createCategory = async function(event, refreshCallback = null) {
    event.preventDefault();
    const name = document.getElementById('categoryName').value;

    try {
        const response = await api.create('categories', { CategoryName: name });
        if (response.success) {
            alert('Category created successfully!');
            closeProductModal();
            // If there's a refresh callback, call it to reload the parent modal
            if (refreshCallback && typeof refreshCallback === 'function') {
                await refreshCallback();
            } else if (refreshCallback && typeof refreshCallback === 'string') {
                // If it's a string, evaluate it as a function call
                eval(refreshCallback);
            } else {
                closeProductModal();
            }
        } else {
            alert(response.message || 'Failed to create category');
        }
    } catch (error) {
        console.error('Error creating category:', error);
        alert('Error creating category: ' + (error.message || 'Unknown error'));
    }
}

window.editCategory = async function(categoryId) {
    try {
        const response = await api.getById('categories', categoryId);
        if (response.success && response.data) {
            const category = response.data;
            const modalContent = `
                <h2>Edit Category</h2>
                <form id="editCategoryForm" onsubmit="updateCategory(event, '${categoryId}')">
                    <div class="form-group">
                        <label>Category Name *</label>
                        <input type="text" id="editCategoryName" value="${category.CategoryName}" required>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeProductModal()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Category</button>
                    </div>
                </form>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error loading category:', error);
        alert('Error loading category');
    }
}

window.updateCategory = async function(event, categoryId) {
    event.preventDefault();
    const name = document.getElementById('editCategoryName').value;

    try {
        const response = await api.update('categories', categoryId, { CategoryName: name });
        if (response.success) {
            alert('Category updated successfully!');
            closeProductModal();
            closeProductModal();
        } else {
            alert(response.message || 'Failed to update category');
        }
    } catch (error) {
        console.error('Error updating category:', error);
        alert('Error updating category: ' + (error.message || 'Unknown error'));
    }
}

window.deleteCategory = async function(categoryId) {
    if (!confirm('Are you sure you want to delete this category? This will also delete all groups and items under it.')) {
        return;
    }

    try {
        const response = await api.delete('categories', categoryId);
        if (response.success) {
            alert('Category deleted successfully!');
            closeProductModal();
        } else {
            alert(response.message || 'Failed to delete category');
        }
    } catch (error) {
        console.error('Error deleting category:', error);
        alert('Error deleting category: ' + (error.message || 'Unknown error'));
    }
}

// Group Management
window.showCreateGroupModal = async function(refreshCallback = null) {
    try {
        const response = await api.getAll('categories');
        const categories = response.success ? response.data : [];

        // Store the refresh callback in a global variable so it can be accessed
        if (refreshCallback) {
            window._groupRefreshCallback = refreshCallback;
        } else {
            window._groupRefreshCallback = null;
        }

        const refreshAction = refreshCallback ? 'createGroupWithRefresh(event)' : 'createGroup(event)';
        const modalContent = `
            <h2>Create Group</h2>
            <form id="createGroupForm" onsubmit="${refreshAction}">
                <div class="form-group">
                    <label>Category *</label>
                    <div style="display: flex; gap: 0.5rem; align-items: flex-start;">
                        <select id="groupCategory" required style="flex: 1;">
                            <option value="">Select Category</option>
                            ${categories.map(c => `<option value="${c.CategoryID}">${c.CategoryName}</option>`).join('')}
                        </select>
                        <button type="button" class="btn btn-secondary" onclick="showCreateCategoryModalFromGroup()" style="white-space: nowrap; margin-top: 0;">
                            <i class="fas fa-plus"></i> New
                        </button>
                    </div>
                </div>
                <div class="form-group">
                    <label>Group Name *</label>
                    <input type="text" id="groupName" required placeholder="e.g., Laptops, Phones">
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeProductModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Create Group</button>
                </div>
            </form>
        `;
        showModal(modalContent);
    } catch (error) {
        console.error('Error loading categories:', error);
        alert('Error loading categories');
    }
}

// Wrapper function to handle refresh callback
window.createGroupWithRefresh = async function(event) {
    const callback = window._groupRefreshCallback;
    await createGroup(event, callback);
}

// Helper function to show group modal from sales item form
window.showCreateGroupModalFromSalesItem = async function(fromProductForm = false) {
    const refreshCallback = `showCreateSalesItemModal(${fromProductForm})`;
    await showCreateGroupModal(refreshCallback);
}

window.createGroup = async function(event, refreshCallback = null) {
    event.preventDefault();
    const categoryId = document.getElementById('groupCategory').value;
    const name = document.getElementById('groupName').value;

    try {
        const response = await api.create('groups', { CategoryID: categoryId, GroupName: name });
        if (response.success) {
            alert('Group created successfully!');
            closeProductModal();
            // If there's a refresh callback, call it to reload the parent modal
            if (refreshCallback && typeof refreshCallback === 'function') {
                await refreshCallback();
            } else if (refreshCallback && typeof refreshCallback === 'string') {
                // If it's a string, evaluate it as a function call
                eval(refreshCallback);
            } else {
                closeProductModal();
            }
        } else {
            alert(response.message || 'Failed to create group');
        }
    } catch (error) {
        console.error('Error creating group:', error);
        alert('Error creating group: ' + (error.message || 'Unknown error'));
    }
}

window.editGroup = async function(groupId) {
    try {
        const [groupRes, categoriesRes] = await Promise.all([
            api.getById('groups', groupId),
            api.getAll('categories')
        ]);

        if (groupRes.success && groupRes.data) {
            const group = groupRes.data;
            const categories = categoriesRes.success ? categoriesRes.data : [];

            const modalContent = `
                <h2>Edit Group</h2>
                <form id="editGroupForm" onsubmit="updateGroup(event, '${groupId}')">
                    <div class="form-group">
                        <label>Category *</label>
                        <select id="editGroupCategory" required>
                            <option value="">Select Category</option>
                            ${categories.map(c => 
                                `<option value="${c.CategoryID}" ${c.CategoryID === group.CategoryID ? 'selected' : ''}>${c.CategoryName}</option>`
                            ).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Group Name *</label>
                        <input type="text" id="editGroupName" value="${group.GroupName}" required>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeProductModal()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Group</button>
                    </div>
                </form>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error loading group:', error);
        alert('Error loading group');
    }
}

window.updateGroup = async function(event, groupId) {
    event.preventDefault();
    const categoryId = document.getElementById('editGroupCategory').value;
    const name = document.getElementById('editGroupName').value;

    try {
        const response = await api.update('groups', groupId, { CategoryID: categoryId, GroupName: name });
        if (response.success) {
            alert('Group updated successfully!');
            closeProductModal();
            closeProductModal();
        } else {
            alert(response.message || 'Failed to update group');
        }
    } catch (error) {
        console.error('Error updating group:', error);
        alert('Error updating group: ' + (error.message || 'Unknown error'));
    }
}

window.deleteGroup = async function(groupId) {
    if (!confirm('Are you sure you want to delete this group? This will also delete all sales items under it.')) {
        return;
    }

    try {
        const response = await api.delete('groups', groupId);
        if (response.success) {
            alert('Group deleted successfully!');
            closeProductModal();
        } else {
            alert(response.message || 'Failed to delete group');
        }
    } catch (error) {
        console.error('Error deleting group:', error);
        alert('Error deleting group: ' + (error.message || 'Unknown error'));
    }
}

// Sales Item Management - Updated to work from both Product Setup and Product Creation
window.showCreateSalesItemModal = async function(fromProductForm = false) {
    try {
        const [categoriesRes, groupsRes] = await Promise.all([
            api.getAll('categories'),
            api.getAll('groups')
        ]);

        const categories = categoriesRes.success ? categoriesRes.data : [];
        const groups = groupsRes.success ? groupsRes.data : [];

        const cancelAction = fromProductForm ? 'closeProductModal(); showCreateProductModal();' : 'closeProductModal();';

        const modalContent = `
            <h2>Create Base Item (Sales Item)</h2>
            <div style="background: #fef3c7; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1.5rem; font-size: 0.875rem;">
                <strong>ℹ️ Info:</strong> Create a base item first, then you can create product variants from it.
            </div>
            <form id="createSalesItemForm" onsubmit="createSalesItem(event, ${fromProductForm})">
                <div class="form-group">
                    <label>Category</label>
                    <div style="display: flex; gap: 0.5rem; align-items: flex-start;">
                        <select id="salesItemCategory" onchange="loadGroupsForCategory()" style="flex: 1;">
                            <option value="">Select Category</option>
                            ${categories.map(c => `<option value="${c.CategoryID}">${c.CategoryName}</option>`).join('')}
                        </select>
                        <button type="button" class="btn btn-secondary" onclick="showCreateCategoryModalFromSalesItem(${fromProductForm})" style="white-space: nowrap; margin-top: 0;">
                            <i class="fas fa-plus"></i> New
                        </button>
                    </div>
                </div>
                <div class="form-group">
                    <label>Group *</label>
                    <div style="display: flex; gap: 0.5rem; align-items: flex-start;">
                        <select id="salesItemGroup" required style="flex: 1;">
                            <option value="">Select Group</option>
                            ${groups.map(g => `<option value="${g.GroupID}">${g.GroupName}</option>`).join('')}
                        </select>
                        <button type="button" class="btn btn-secondary" onclick="showCreateGroupModalFromSalesItem(${fromProductForm})" style="white-space: nowrap; margin-top: 0;">
                            <i class="fas fa-plus"></i> New
                        </button>
                    </div>
                </div>
                <div class="form-group">
                    <label>Item Name *</label>
                    <input type="text" id="salesItemName" required placeholder="e.g., MacBook Pro, iPhone 15">
                </div>
                <div class="form-group">
                    <label>Description</label>
                    <textarea id="salesItemDescription" rows="3" placeholder="Item description"></textarea>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="${cancelAction}">Cancel</button>
                    <button type="submit" class="btn btn-primary">Create Item</button>
                </div>
            </form>
        `;
        showModal(modalContent);
    } catch (error) {
        console.error('Error loading form data:', error);
        alert('Error loading form data');
    }
}

window.editSalesItem = async function(salesItemId) {
    try {
        const [itemRes, groupsRes, categoriesRes] = await Promise.all([
            api.getById('sales-items', salesItemId),
            api.getAll('groups'),
            api.getAll('categories')
        ]);

        if (itemRes.success && itemRes.data) {
            const item = itemRes.data;
            const groups = groupsRes.success ? groupsRes.data : [];
            const categories = categoriesRes.success ? categoriesRes.data : [];
            
            // Find the category for the current group
            const currentGroup = groups.find(g => g.GroupID === item.GroupID);
            const currentCategoryId = currentGroup ? currentGroup.CategoryID : '';

            const modalContent = `
                <h2>Edit Sales Item</h2>
                <form id="editSalesItemForm" onsubmit="updateSalesItem(event, '${salesItemId}')">
                    <div class="form-group">
                        <label>Category</label>
                        <div style="display: flex; gap: 0.5rem; align-items: flex-start;">
                            <select id="editSalesItemCategory" onchange="loadGroupsForCategoryEdit('${salesItemId}')" style="flex: 1;">
                                <option value="">Select Category</option>
                                ${categories.map(c => 
                                    `<option value="${c.CategoryID}" ${c.CategoryID === currentCategoryId ? 'selected' : ''}>${c.CategoryName}</option>`
                                ).join('')}
                            </select>
                            <button type="button" class="btn btn-secondary" onclick="showCreateCategoryModalFromEditSalesItem('${salesItemId}')" style="white-space: nowrap; margin-top: 0;">
                                <i class="fas fa-plus"></i> New
                            </button>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Group *</label>
                        <div style="display: flex; gap: 0.5rem; align-items: flex-start;">
                            <select id="editSalesItemGroup" required style="flex: 1;">
                                <option value="">Select Group</option>
                                ${groups.map(g => 
                                    `<option value="${g.GroupID}" ${g.GroupID === item.GroupID ? 'selected' : ''}>${g.GroupName}</option>`
                                ).join('')}
                            </select>
                            <button type="button" class="btn btn-secondary" onclick="showCreateGroupModalFromEditSalesItem('${salesItemId}')" style="white-space: nowrap; margin-top: 0;">
                                <i class="fas fa-plus"></i> New
                            </button>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Item Name *</label>
                        <input type="text" id="editSalesItemName" value="${item.ItemName}" required>
                    </div>
                    <div class="form-group">
                        <label>Description</label>
                        <textarea id="editSalesItemDescription" rows="3">${item.Description || ''}</textarea>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeProductModal()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Item</button>
                    </div>
                </form>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error loading sales item:', error);
        alert('Error loading sales item');
    }
}

window.updateSalesItem = async function(event, salesItemId) {
    event.preventDefault();
    const groupId = document.getElementById('editSalesItemGroup').value;
    const name = document.getElementById('editSalesItemName').value;
    const description = document.getElementById('editSalesItemDescription').value;

    try {
        const response = await api.update('sales-items', salesItemId, {
            GroupID: groupId,
            ItemName: name,
            Description: description || null
        });

        if (response.success) {
            alert('Sales item updated successfully!');
            closeProductModal();
            closeProductModal();
        } else {
            alert(response.message || 'Failed to update sales item');
        }
    } catch (error) {
        console.error('Error updating sales item:', error);
        alert('Error updating sales item: ' + (error.message || 'Unknown error'));
    }
}

window.deleteSalesItem = async function(salesItemId) {
    if (!confirm('Are you sure you want to delete this sales item? This will also delete all products under it.')) {
        return;
    }

    try {
        const response = await api.delete('sales-items', salesItemId);
        if (response.success) {
            alert('Sales item deleted successfully!');
            closeProductModal();
        } else {
            alert(response.message || 'Failed to delete sales item');
        }
    } catch (error) {
        console.error('Error deleting sales item:', error);
        alert('Error deleting sales item: ' + (error.message || 'Unknown error'));
    }
}

window.closeProductModal = function() {
    const modal = document.getElementById('modal');
    if (modal) modal.classList.remove('active');
}

