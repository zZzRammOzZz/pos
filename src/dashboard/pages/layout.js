// Layout Pages Management - POS Screen Layout Editor
let layoutPageInitialized = false;
let currentPageId = null;
let selectedProducts = [];
let draggedButton = null;

window.loadLayoutPageContent = async function() {
    const page = document.getElementById('layout-page');
    
    if (!layoutPageInitialized) {
        page.innerHTML = `
            <div class="page-header">
                <h2>POS Screen Layouts</h2>
                <button class="btn btn-primary" onclick="showCreateLayoutPageModal()">
                    <i class="fas fa-plus"></i> New Layout Page
                </button>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Branch:</label>
                    <select id="layoutBranchFilter" class="filter-input">
                        <option value="">All Branches</option>
                    </select>
                </div>
                <button class="btn btn-secondary" onclick="filterLayoutPages()">
                    <i class="fas fa-filter"></i> Filter
                </button>
                <button class="btn btn-secondary" onclick="refreshLayoutPages()">
                    <i class="fas fa-sync"></i> Refresh
                </button>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 1.5rem;">
                <!-- Layout Pages List -->
                <div class="table-card">
                    <div class="table-header">
                        <h3>Layout Pages</h3>
                        <div class="table-actions">
                            <span id="layoutPagesCount">0 pages</span>
                        </div>
                    </div>
                    <div class="table-container">
                        <table id="layoutPagesTable">
                            <thead>
                                <tr>
                                    <th>Page Name</th>
                                    <th>Branch</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody id="layoutPagesTableBody">
                                <tr><td colspan="3" class="loading">Loading...</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Layout Editor -->
                <div class="table-card">
                    <div class="table-header">
                        <h3 id="editorTitle">Select a layout page to edit</h3>
                        <div class="table-actions" id="editorActions" style="display: none;">
                            <button class="btn btn-primary" onclick="saveLayoutButtons()">
                                <i class="fas fa-save"></i> Save Layout
                            </button>
                        </div>
                    </div>
                    <div id="layoutEditorContainer" style="padding: 1rem; min-height: 400px; background: var(--bg); border-radius: 0.5rem;">
                        <div style="text-align: center; padding: 4rem; color: var(--text-light);">
                            <div style="font-size: 4rem; margin-bottom: 1.5rem; opacity: 0.3;">
                                <i class="fas fa-th-large"></i>
                            </div>
                            <h3 style="color: var(--text); margin-bottom: 0.5rem;">No Layout Selected</h3>
                            <p style="font-size: 0.875rem;">Select a layout page from the list to start editing your POS screen</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Products Sidebar (shown when editing) -->
            <div id="productsSidebar" class="products-sidebar" style="display: none;">
                <div class="products-sidebar-header">
                    <h3>Available Products</h3>
                    <button class="btn-icon" onclick="closeProductsSidebar()" style="color: var(--text-light);">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="products-sidebar-search">
                    <input type="text" id="productSearchInput" placeholder="Search products..." onkeyup="filterProductsList()">
                </div>
                <div class="products-sidebar-list" id="productsSidebarList">
                    <!-- Products will be loaded here -->
                </div>
            </div>
        `;
        layoutPageInitialized = true;
    }

    await loadLayoutPagesData();
    await loadBranchesForLayoutFilter();
}

async function loadLayoutPagesData() {
    try {
        const branchId = document.getElementById('layoutBranchFilter')?.value || '';

        const params = {};
        if (branchId) params.branch_id = branchId;

        const response = await api.getLayoutPages(params);
        
        if (response.success && response.data) {
            displayLayoutPagesTable(response.data);
            document.getElementById('layoutPagesCount').textContent = `${response.data.length} pages`;
        } else {
            document.getElementById('layoutPagesTableBody').innerHTML = 
                '<tr><td colspan="3" class="loading">No layout pages found</td></tr>';
            document.getElementById('layoutPagesCount').textContent = '0 pages';
        }
    } catch (error) {
        console.error('Error loading layout pages:', error);
        document.getElementById('layoutPagesTableBody').innerHTML = 
            '<tr><td colspan="3" class="loading" style="color: red;">Error loading layout pages</td></tr>';
    }
}

async function loadBranchesForLayoutFilter() {
    try {
        const response = await api.getBranches();
        const select = document.getElementById('layoutBranchFilter');
        
        if (response.success && response.data) {
            response.data.forEach(branch => {
                const option = document.createElement('option');
                option.value = branch.BranchID;
                option.textContent = branch.BranchName;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading branches:', error);
    }
}

function displayLayoutPagesTable(pages) {
    const tbody = document.getElementById('layoutPagesTableBody');
    
    if (!pages || pages.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="loading">No layout pages found</td></tr>';
        return;
    }

    // Load branches to get names
    api.getBranches().then(branchesRes => {
        const branches = branchesRes.success ? branchesRes.data : [];
        const branchMap = {};
        branches.forEach(b => branchMap[b.BranchID] = b.BranchName);
        
        tbody.innerHTML = pages.map(page => `
            <tr>
                <td><strong>${page.PageName || 'N/A'}</strong></td>
                <td>${branchMap[page.BranchID] || 'N/A'}</td>
                <td>
                    <button class="btn-icon" onclick="editLayoutPage('${page.PageID}')" title="Edit Layout">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="deleteLayoutPage('${page.PageID}')" title="Delete" style="color: var(--danger);">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }).catch(() => {
        // Fallback if branches fail to load
        tbody.innerHTML = pages.map(page => `
            <tr>
                <td><strong>${page.PageName || 'N/A'}</strong></td>
                <td>N/A</td>
                <td>
                    <button class="btn-icon" onclick="editLayoutPage('${page.PageID}')" title="Edit Layout">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="deleteLayoutPage('${page.PageID}')" title="Delete" style="color: var(--danger);">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    });
}

window.editLayoutPage = async function(pageId) {
    currentPageId = pageId;
    
    try {
        const [pageRes, buttonsRes, productsRes] = await Promise.all([
            api.getLayoutPage(pageId),
            api.getLayoutButtons({ page_id: pageId }),
            api.getProducts()
        ]);

        if (pageRes.success && pageRes.data) {
            const page = pageRes.data;
            const buttons = buttonsRes.success ? buttonsRes.data : [];
            const products = productsRes.success ? productsRes.data : [];

            // Update editor title
            document.getElementById('editorTitle').textContent = `Editing: ${page.PageName}`;
            document.getElementById('editorActions').style.display = 'flex';
            
            // Update POS screen title
            const posTitle = document.querySelector('.pos-page-title');
            if (posTitle) {
                posTitle.textContent = page.PageName;
            }

            // Load products for sidebar
            window.allProducts = products;
            loadProductsForSidebar(products);

            // Create layout editor
            createLayoutEditor(buttons, products);
            
            // Show products sidebar
            document.getElementById('productsSidebar').style.display = 'block';
        }
    } catch (error) {
        console.error('Error loading layout page:', error);
        alert('Error loading layout page');
    }
}

function createLayoutEditor(buttons, products) {
    const container = document.getElementById('layoutEditorContainer');
    
    // Create a professional fixed POS screen layout
    container.innerHTML = `
        <div class="pos-screen-container">
            <!-- POS Screen Header (Fixed) -->
            <div class="pos-screen-header">
                <div class="pos-header-left">
                    <i class="fas fa-store"></i>
                    <span class="pos-store-name">POS System</span>
                </div>
                <div class="pos-header-center">
                    <span class="pos-page-title" id="posPageTitle">Main Menu</span>
                </div>
                <div class="pos-header-right">
                    <span class="pos-time" id="posTime">${new Date().toLocaleTimeString()}</span>
                </div>
            </div>

            <!-- POS Screen Main Area (Fixed Grid) -->
            <div class="pos-screen-main">
                <div class="pos-button-grid" id="layoutGrid">
                    <!-- Product buttons will be positioned here -->
                </div>
            </div>

            <!-- POS Screen Footer (Fixed) -->
            <div class="pos-screen-footer">
                <div class="pos-footer-left">
                    <button class="pos-footer-btn">
                        <i class="fas fa-arrow-left"></i> Back
                    </button>
                </div>
                <div class="pos-footer-center">
                    <span class="pos-footer-info">Drag products to add buttons</span>
                </div>
                <div class="pos-footer-right">
                    <button class="pos-footer-btn">
                        <i class="fas fa-cog"></i> Settings
                    </button>
                </div>
            </div>
        </div>
        
        <div class="layout-editor-info">
            <p>
                <i class="fas fa-info-circle"></i> 
                Drag products from the sidebar onto the grid to add buttons. Click and drag existing buttons to reposition them within the grid cells.
            </p>
        </div>
    `;

    // Update page title
    const pageTitle = document.querySelector('.pos-page-title');
    if (pageTitle) {
        // Will be updated by editLayoutPage function
    }

    // Render existing buttons
    buttons.forEach(button => {
        const product = products.find(p => p.ProductID === button.ProductID);
        if (product) {
            addButtonToGrid(button, product);
        }
    });

    // Make grid droppable
    const grid = document.getElementById('layoutGrid');
    grid.addEventListener('dragover', handleDragOver);
    grid.addEventListener('drop', handleDrop);
    
    // Update time every second
    setInterval(() => {
        const timeEl = document.getElementById('posTime');
        if (timeEl) {
            timeEl.textContent = new Date().toLocaleTimeString();
        }
    }, 1000);
}

function addButtonToGrid(button, product) {
    const grid = document.getElementById('layoutGrid');
    const buttonEl = document.createElement('div');
    buttonEl.className = 'pos-product-button';
    buttonEl.dataset.buttonId = button.ButtonID;
    
    // Calculate grid position (snap to grid cells)
    const cellSize = 120; // Each grid cell is 120px
    const cols = Math.floor((button.X || 0) / cellSize);
    const rows = Math.floor((button.Y || 0) / cellSize);
    const gridX = cols * cellSize;
    const gridY = rows * cellSize;
    
    buttonEl.style.left = `${gridX}px`;
    buttonEl.style.top = `${gridY}px`;
    buttonEl.style.width = `${button.Width || 110}px`;
    buttonEl.style.height = `${button.Height || 110}px`;
    buttonEl.style.backgroundColor = button.Color || '#4f46e5';
    
    const productName = (product.ItemName || product.SKU || 'Product').substring(0, 15);
    const price = formatCurrency(product.UnitPrice || 0);
    
    buttonEl.innerHTML = `
        <div class="pos-button-content">
            <div class="pos-button-name">${productName}${(product.ItemName || product.SKU || 'Product').length > 15 ? '...' : ''}</div>
            <div class="pos-button-price">${price}</div>
        </div>
        <button class="pos-button-delete" onclick="removeLayoutButton('${button.ButtonID}')" title="Remove">
            <i class="fas fa-times"></i>
        </button>
        <div class="pos-button-edit" onclick="editButtonProperties('${button.ButtonID}')" title="Edit">
            <i class="fas fa-edit"></i>
        </div>
    `;

    // Make draggable
    makeButtonDraggable(buttonEl, button.ButtonID);
    
    grid.appendChild(buttonEl);
}

function makeButtonDraggable(element, buttonId) {
    let isDragging = false;
    let startX, startY, initialX, initialY;

    element.addEventListener('mousedown', (e) => {
        if (e.target.closest('.pos-button-delete') || e.target.closest('.pos-button-edit')) return;
        
        isDragging = true;
        draggedButton = buttonId;
        startX = e.clientX;
        startY = e.clientY;
        
        const rect = element.getBoundingClientRect();
        const gridRect = document.getElementById('layoutGrid').getBoundingClientRect();
        initialX = rect.left - gridRect.left;
        initialY = rect.top - gridRect.top;
        
        element.style.cursor = 'grabbing';
        element.style.zIndex = '1000';
        element.style.opacity = '0.8';
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging || draggedButton !== buttonId) return;
        
        const gridRect = document.getElementById('layoutGrid').getBoundingClientRect();
        const newX = initialX + (e.clientX - startX);
        const newY = initialY + (e.clientY - startY);
        
        // Snap to grid (120px grid cells)
        const cellSize = 120;
        const snapX = Math.round(newX / cellSize) * cellSize;
        const snapY = Math.round(newY / cellSize) * cellSize;
        
        // Constrain to grid bounds
        const maxX = Math.floor((gridRect.width - parseInt(element.style.width)) / cellSize) * cellSize;
        const maxY = Math.floor((gridRect.height - parseInt(element.style.height)) / cellSize) * cellSize;
        
        element.style.left = `${Math.max(0, Math.min(snapX, maxX))}px`;
        element.style.top = `${Math.max(0, Math.min(snapY, maxY))}px`;
    });

    document.addEventListener('mouseup', () => {
        if (isDragging && draggedButton === buttonId) {
            isDragging = false;
            draggedButton = null;
            element.style.cursor = 'pointer';
            element.style.zIndex = '10';
            element.style.opacity = '1';
        }
    });
}

function loadProductsForSidebar(products) {
    const list = document.getElementById('productsSidebarList');
    list.innerHTML = products.map(product => `
        <div class="product-item" draggable="true" data-product-id="${product.ProductID}" data-product-name="${product.ItemName || product.SKU || 'Product'}" data-product-price="${product.UnitPrice || 0}">
            <div class="product-item-info">
                <strong>${product.ItemName || product.SKU || 'Product'}</strong>
                <span>${formatCurrency(product.UnitPrice || 0)}</span>
            </div>
        </div>
    `).join('');

    // Add drag start handlers
    list.querySelectorAll('.product-item').forEach(item => {
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('productId', item.dataset.productId);
            e.dataTransfer.setData('productName', item.dataset.productName);
            e.dataTransfer.setData('productPrice', item.dataset.productPrice);
        });
    });
}

function handleDragOver(e) {
    e.preventDefault();
}

async function handleDrop(e) {
    e.preventDefault();
    const productId = e.dataTransfer.getData('productId');
    const productName = e.dataTransfer.getData('productName');
    const productPrice = parseFloat(e.dataTransfer.getData('productPrice'));

    if (!productId || !currentPageId) return;

    const gridRect = e.currentTarget.getBoundingClientRect();
    const cellSize = 120;
    const x = Math.floor((e.clientX - gridRect.left) / cellSize) * cellSize;
    const y = Math.floor((e.clientY - gridRect.top) / cellSize) * cellSize;

    // Create new button
    try {
        const response = await api.createLayoutButton({
            PageID: currentPageId,
            ProductID: productId,
            X: Math.max(0, x),
            Y: Math.max(0, y),
            Width: 110,
            Height: 110,
            Color: '#4f46e5'
        });

        if (response.success) {
            // Reload the editor
            await editLayoutPage(currentPageId);
        }
    } catch (error) {
        console.error('Error creating layout button:', error);
        alert('Error adding product to layout');
    }
}

window.removeLayoutButton = async function(buttonId) {
    if (!confirm('Remove this button from the layout?')) return;

    try {
        const response = await api.deleteLayoutButton(buttonId);
        if (response.success) {
            await editLayoutPage(currentPageId);
        }
    } catch (error) {
        console.error('Error deleting layout button:', error);
        alert('Error removing button');
    }
}

async function saveLayoutButtons() {
    if (!currentPageId) return;

    const buttons = document.querySelectorAll('.layout-button');
    const updates = [];

    for (const button of buttons) {
        const buttonId = button.dataset.buttonId;
        const x = parseInt(button.style.left);
        const y = parseInt(button.style.top);
        const width = parseInt(button.style.width);
        const height = parseInt(button.style.height);
        const color = button.style.backgroundColor;

        updates.push(
            api.updateLayoutButton(buttonId, {
                X: x,
                Y: y,
                Width: width,
                Height: height,
                Color: color
            })
        );
    }

    try {
        await Promise.all(updates);
        alert('Layout saved successfully!');
    } catch (error) {
        console.error('Error saving layout:', error);
        alert('Error saving layout');
    }
}

window.filterLayoutPages = function() {
    loadLayoutPagesData();
}

window.refreshLayoutPages = function() {
    loadLayoutPagesData();
}

window.showCreateLayoutPageModal = function() {
    const modalContent = `
        <h2>Create Layout Page</h2>
        <form id="createLayoutPageForm" onsubmit="createLayoutPage(event)">
            <div class="form-group">
                <label>Page Name *</label>
                <input type="text" id="layoutPageName" required placeholder="e.g., Main Menu, Beverages">
            </div>
            <div class="form-group">
                <label>Branch *</label>
                <select id="layoutPageBranch" required>
                    <option value="">Select Branch</option>
                </select>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Layout Page</button>
            </div>
        </form>
    `;
    showModal(modalContent);
    
    // Load branches
    api.getBranches().then(response => {
        if (response.success && response.data) {
            const select = document.getElementById('layoutPageBranch');
            response.data.forEach(branch => {
                const option = document.createElement('option');
                option.value = branch.BranchID;
                option.textContent = branch.BranchName;
                select.appendChild(option);
            });
        }
    });
}

window.createLayoutPage = async function(event) {
    event.preventDefault();
    
    const name = document.getElementById('layoutPageName').value;
    const branchId = document.getElementById('layoutPageBranch').value;

    try {
        const response = await api.createLayoutPage({
            PageName: name,
            BranchID: branchId
        });

        if (response.success) {
            alert('Layout page created successfully!');
            closeModal();
            loadLayoutPagesData();
        } else {
            alert(response.message || 'Failed to create layout page');
        }
    } catch (error) {
        console.error('Error creating layout page:', error);
        alert('Error creating layout page: ' + (error.message || 'Unknown error'));
    }
}

window.deleteLayoutPage = async function(pageId) {
    if (!confirm('Are you sure you want to delete this layout page? This will also delete all buttons on it.')) {
        return;
    }

    try {
        const response = await api.deleteLayoutPage(pageId);
        if (response.success) {
            alert('Layout page deleted successfully!');
            if (currentPageId === pageId) {
                currentPageId = null;
                document.getElementById('layoutEditorContainer').innerHTML = `
                    <div style="text-align: center; padding: 4rem; color: var(--text-light);">
                        <div style="font-size: 4rem; margin-bottom: 1.5rem; opacity: 0.3;">
                            <i class="fas fa-th-large"></i>
                        </div>
                        <h3 style="color: var(--text); margin-bottom: 0.5rem;">No Layout Selected</h3>
                        <p style="font-size: 0.875rem;">Select a layout page from the list to start editing your POS screen</p>
                    </div>
                `;
                document.getElementById('editorTitle').textContent = 'Select a layout page to edit';
                document.getElementById('editorActions').style.display = 'none';
                document.getElementById('productsSidebar').style.display = 'none';
            }
            loadLayoutPagesData();
        } else {
            alert(response.message || 'Failed to delete layout page');
        }
    } catch (error) {
        console.error('Error deleting layout page:', error);
        alert('Error deleting layout page: ' + (error.message || 'Unknown error'));
    }
}

window.filterProductsList = function() {
    const searchTerm = document.getElementById('productSearchInput').value.toLowerCase();
    const items = document.querySelectorAll('.product-item');
    
    items.forEach(item => {
        const name = item.dataset.productName.toLowerCase();
        if (name.includes(searchTerm)) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

window.closeProductsSidebar = function() {
    document.getElementById('productsSidebar').style.display = 'none';
}

window.closeModal = function() {
    const modal = document.getElementById('modal');
    if (modal) modal.classList.remove('active');
}

window.editButtonProperties = async function(buttonId) {
    try {
        const [buttonRes, productsRes] = await Promise.all([
            api.getLayoutButton(buttonId),
            api.getProducts()
        ]);

        if (buttonRes.success && buttonRes.data) {
            const button = buttonRes.data;
            const products = productsRes.success ? productsRes.data : [];
            const currentProduct = products.find(p => p.ProductID === button.ProductID);

            const modalContent = `
                <h2>Edit Button Properties</h2>
                <form id="editButtonForm" onsubmit="updateButtonProperties(event, '${buttonId}')">
                    <div class="form-group">
                        <label>Product</label>
                        <select id="editButtonProduct" required>
                            ${products.map(p => `
                                <option value="${p.ProductID}" ${p.ProductID === button.ProductID ? 'selected' : ''}>
                                    ${p.ItemName || p.SKU || 'Product'} - ${formatCurrency(p.UnitPrice || 0)}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Button Color</label>
                        <input type="color" id="editButtonColor" value="${button.Color || '#4f46e5'}">
                    </div>
                    <div class="form-group">
                        <label>Width (px)</label>
                        <input type="number" id="editButtonWidth" value="${button.Width || 110}" min="80" max="200" step="10">
                    </div>
                    <div class="form-group">
                        <label>Height (px)</label>
                        <input type="number" id="editButtonHeight" value="${button.Height || 110}" min="80" max="200" step="10">
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Button</button>
                    </div>
                </form>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error loading button:', error);
        alert('Error loading button properties');
    }
}

window.updateButtonProperties = async function(event, buttonId) {
    event.preventDefault();
    
    const productId = document.getElementById('editButtonProduct').value;
    const color = document.getElementById('editButtonColor').value;
    const width = parseInt(document.getElementById('editButtonWidth').value);
    const height = parseInt(document.getElementById('editButtonHeight').value);

    try {
        // Get current position
        const buttonEl = document.querySelector(`[data-button-id="${buttonId}"]`);
        const currentX = parseInt(buttonEl.style.left);
        const currentY = parseInt(buttonEl.style.top);

        const response = await api.updateLayoutButton(buttonId, {
            ProductID: productId,
            X: currentX,
            Y: currentY,
            Width: width,
            Height: height,
            Color: color
        });

        if (response.success) {
            closeModal();
            await editLayoutPage(currentPageId);
        } else {
            alert(response.message || 'Failed to update button');
        }
    } catch (error) {
        console.error('Error updating button:', error);
        alert('Error updating button: ' + (error.message || 'Unknown error'));
    }
}

