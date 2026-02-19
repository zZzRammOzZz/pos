// Branches Management Page
let branchesPageInitialized = false;

window.loadBranchesPageContent = async function() {
    const page = document.getElementById('branches-page');
    
    if (!branchesPageInitialized) {
        page.innerHTML = `
            <div class="page-header">
                <h2>Branches Management</h2>
                <button class="btn btn-primary" onclick="showCreateBranchModal()">
                    <i class="fas fa-plus"></i> New Branch
                </button>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Search:</label>
                    <input type="text" id="branchesSearch" class="filter-input" placeholder="Search branches...">
                </div>
                <button class="btn btn-secondary" onclick="filterBranches()">
                    <i class="fas fa-filter"></i> Filter
                </button>
                <button class="btn btn-secondary" onclick="refreshBranches()">
                    <i class="fas fa-sync"></i> Refresh
                </button>
            </div>

            <div class="table-card">
                <div class="table-header">
                    <h3>Branches</h3>
                    <div class="table-actions">
                        <span id="branchesCount">0 branches</span>
                    </div>
                </div>
                <div class="table-container">
                    <table id="branchesTable">
                        <thead>
                            <tr>
                                <th>Branch Name</th>
                                <th>Address</th>
                                <th>City</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="branchesTableBody">
                            <tr><td colspan="4" class="loading">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        branchesPageInitialized = true;
    }

    await loadBranchesData();
}

async function loadBranchesData() {
    try {
        const searchTerm = document.getElementById('branchesSearch')?.value || '';

        const response = await api.getBranches();
        
        if (response.success && response.data) {
            let branches = response.data;
            
            // Client-side search filtering
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                branches = branches.filter(branch => 
                    (branch.BranchName && branch.BranchName.toLowerCase().includes(search)) ||
                    (branch.Address && branch.Address.toLowerCase().includes(search)) ||
                    (branch.City && branch.City.toLowerCase().includes(search))
                );
            }
            
            displayBranchesTable(branches);
            document.getElementById('branchesCount').textContent = `${branches.length} branches`;
        } else {
            document.getElementById('branchesTableBody').innerHTML = 
                '<tr><td colspan="4" class="loading">No branches found</td></tr>';
            document.getElementById('branchesCount').textContent = '0 branches';
        }
    } catch (error) {
        console.error('Error loading branches:', error);
        document.getElementById('branchesTableBody').innerHTML = 
            '<tr><td colspan="4" class="loading" style="color: red;">Error loading branches</td></tr>';
    }
}

function displayBranchesTable(branches) {
    const tbody = document.getElementById('branchesTableBody');
    
    if (!branches || branches.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="loading">No branches found</td></tr>';
        return;
    }

    tbody.innerHTML = branches.map(branch => `
        <tr>
            <td><strong>${branch.BranchName || 'N/A'}</strong></td>
            <td>${branch.Address || '-'}</td>
            <td>${branch.City || '-'}</td>
            <td>
                <button class="btn-icon" onclick="viewBranch('${branch.BranchID}')" title="View">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn-icon" onclick="editBranch('${branch.BranchID}')" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon" onclick="deleteBranch('${branch.BranchID}')" title="Delete" style="color: var(--danger);">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

window.filterBranches = function() {
    loadBranchesData();
}

window.refreshBranches = function() {
    loadBranchesData();
}

window.viewBranch = async function(branchId) {
    try {
        const [branchRes, employeesRes, inventoryRes] = await Promise.all([
            api.getById('branches', branchId),
            api.getEmployees({ branch_id: branchId }),
            api.getInventory({ branch_id: branchId })
        ]);

        if (branchRes.success && branchRes.data) {
            const branch = branchRes.data;
            const employees = employeesRes.success ? employeesRes.data : [];
            const inventory = inventoryRes.success ? (inventoryRes.data.inventory || inventoryRes.data) : [];
            
            const totalInventoryValue = inventory.reduce((sum, inv) => {
                return sum + ((inv.Quantity || 0) * (parseFloat(inv.UnitPrice) || 0));
            }, 0);

            const modalContent = `
                <h2>Branch Details</h2>
                <div class="order-details">
                    <div class="detail-row">
                        <strong>Branch ID:</strong> ${branch.BranchID}
                    </div>
                    <div class="detail-row">
                        <strong>Branch Name:</strong> ${branch.BranchName || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Address:</strong> ${branch.Address || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>City:</strong> ${branch.City || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Employees:</strong> ${employees.length}
                    </div>
                    <div class="detail-row">
                        <strong>Inventory Items:</strong> ${inventory.length}
                    </div>
                    <div class="detail-row">
                        <strong>Total Inventory Value:</strong> <span style="font-size: 1.1em; color: var(--success);">${formatCurrency(totalInventoryValue)}</span>
                    </div>
                </div>

                ${employees.length > 0 ? `
                    <h3 style="margin-top: 1.5rem;">Employees</h3>
                    <table style="width: 100%; margin-top: 1rem;">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Position</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${employees.map(emp => `
                                <tr>
                                    <td>${emp.FirstName || ''} ${emp.LastName || ''}</td>
                                    <td>${emp.Email || 'N/A'}</td>
                                    <td>${emp.Position || 'N/A'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                ` : ''}
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error viewing branch:', error);
        alert('Error loading branch details');
    }
}

window.showCreateBranchModal = function() {
    const modalContent = `
        <h2>Create New Branch</h2>
        <form id="createBranchForm" onsubmit="createBranch(event)">
            <div class="form-group">
                <label>Branch Name *</label>
                <input type="text" id="branchName" required placeholder="e.g., Main Store, Downtown Branch">
            </div>
            <div class="form-group">
                <label>Address</label>
                <input type="text" id="branchAddress" placeholder="Street address">
            </div>
            <div class="form-group">
                <label>City</label>
                <input type="text" id="branchCity" placeholder="City name">
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeBranchModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Branch</button>
            </div>
        </form>
    `;
    showModal(modalContent);
}

window.createBranch = async function(event) {
    event.preventDefault();
    
    const name = document.getElementById('branchName').value;
    const address = document.getElementById('branchAddress').value;
    const city = document.getElementById('branchCity').value;

    try {
        const response = await api.create('branches', {
            BranchName: name,
            Address: address || null,
            City: city || null
        });

        if (response.success) {
            alert('Branch created successfully!');
            closeBranchModal();
            loadBranchesData();
        } else {
            alert(response.message || 'Failed to create branch');
        }
    } catch (error) {
        console.error('Error creating branch:', error);
        alert('Error creating branch: ' + (error.message || 'Unknown error'));
    }
}

window.editBranch = async function(branchId) {
    try {
        const response = await api.getById('branches', branchId);
        if (response.success && response.data) {
            const branch = response.data;
            const modalContent = `
                <h2>Edit Branch</h2>
                <form id="editBranchForm" onsubmit="updateBranch(event, '${branchId}')">
                    <div class="form-group">
                        <label>Branch Name *</label>
                        <input type="text" id="editBranchName" value="${branch.BranchName || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Address</label>
                        <input type="text" id="editBranchAddress" value="${branch.Address || ''}" placeholder="Street address">
                    </div>
                    <div class="form-group">
                        <label>City</label>
                        <input type="text" id="editBranchCity" value="${branch.City || ''}" placeholder="City name">
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeBranchModal()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Branch</button>
                    </div>
                </form>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error loading branch:', error);
        alert('Error loading branch data');
    }
}

window.updateBranch = async function(event, branchId) {
    event.preventDefault();
    
    const name = document.getElementById('editBranchName').value;
    const address = document.getElementById('editBranchAddress').value;
    const city = document.getElementById('editBranchCity').value;

    try {
        const response = await api.update('branches', branchId, {
            BranchName: name,
            Address: address || null,
            City: city || null
        });

        if (response.success) {
            alert('Branch updated successfully!');
            closeBranchModal();
            loadBranchesData();
        } else {
            alert(response.message || 'Failed to update branch');
        }
    } catch (error) {
        console.error('Error updating branch:', error);
        alert('Error updating branch: ' + (error.message || 'Unknown error'));
    }
}

window.deleteBranch = async function(branchId) {
    if (!confirm('Are you sure you want to delete this branch? This will also delete all associated employees, inventory, and sales records.')) {
        return;
    }

    try {
        const response = await api.delete('branches', branchId);
        if (response.success) {
            alert('Branch deleted successfully!');
            loadBranchesData();
        } else {
            alert(response.message || 'Failed to delete branch');
        }
    } catch (error) {
        console.error('Error deleting branch:', error);
        alert('Error deleting branch: ' + (error.message || 'Unknown error'));
    }
}

window.closeBranchModal = function() {
    const modal = document.getElementById('modal');
    if (modal) modal.classList.remove('active');
}

