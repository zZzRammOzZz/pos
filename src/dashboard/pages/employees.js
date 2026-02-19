// Employees Management Page
let employeesPageInitialized = false;

window.loadEmployeesPageContent = async function() {
    const page = document.getElementById('employees-page');
    if (!page) {
        console.error('Employees page element not found');
        return;
    }
    
    // Check if page HTML exists, if not, initialize it
    const tbody = document.getElementById('employeesTableBody');
    if (!employeesPageInitialized || !tbody) {
        page.innerHTML = `
            <div class="page-header">
                <h2>Employees Management</h2>
                <button class="btn btn-primary" onclick="showCreateEmployeeModal()">
                    <i class="fas fa-plus"></i> New Employee
                </button>
            </div>

            <div class="filters-bar">
                <div class="filter-group">
                    <label>Branch:</label>
                    <select id="employeesBranchFilter" class="filter-input">
                        <option value="">All Branches</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>Search:</label>
                    <input type="text" id="employeesSearch" class="filter-input" placeholder="Search by name or email...">
                </div>
                <button class="btn btn-secondary" onclick="filterEmployees()">
                    <i class="fas fa-filter"></i> Filter
                </button>
                <button class="btn btn-secondary" onclick="refreshEmployees()">
                    <i class="fas fa-sync"></i> Refresh
                </button>
            </div>

            <div class="table-card">
                <div class="table-header">
                    <h3>Employees</h3>
                    <div class="table-actions">
                        <span id="employeesCount">0 employees</span>
                    </div>
                </div>
                <div class="table-container">
                    <table id="employeesTable">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Position</th>
                                <th>Branch</th>
                                <th>Date Hired</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="employeesTableBody">
                            <tr><td colspan="6" class="loading">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        employeesPageInitialized = true;
    }

    // Always reload data when page is visited
    // Show loading state
    const tableBody = document.getElementById('employeesTableBody');
    if (tableBody) {
        tableBody.innerHTML = '<tr><td colspan="6" class="loading">Loading...</td></tr>';
    }

    await loadEmployeesData();
    
    // Only load branches filter if the select element exists and needs population
    const branchFilter = document.getElementById('employeesBranchFilter');
    if (branchFilter && branchFilter.children.length <= 1) {
        await loadBranchesForEmployeesFilter();
    }
}

async function loadEmployeesData() {
    try {
        const tbody = document.getElementById('employeesTableBody');
        const countElement = document.getElementById('employeesCount');
        
        if (!tbody) {
            console.error('Employees table body not found');
            return;
        }

        const branchId = document.getElementById('employeesBranchFilter')?.value || '';
        const searchTerm = document.getElementById('employeesSearch')?.value || '';

        const params = {};
        if (branchId) params.branch_id = branchId;

        const response = await api.getEmployees(params);
        
        if (response.success && response.data) {
            let employees = response.data;
            
            // Load branch names for employees
            await enrichEmployeesWithBranchNames(employees);
            
            // Client-side search filtering
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                employees = employees.filter(employee => 
                    (employee.FirstName && employee.FirstName.toLowerCase().includes(search)) ||
                    (employee.LastName && employee.LastName.toLowerCase().includes(search)) ||
                    (employee.Email && employee.Email.toLowerCase().includes(search)) ||
                    (employee.Position && employee.Position.toLowerCase().includes(search))
                );
            }
            
            displayEmployeesTable(employees);
            if (countElement) {
                countElement.textContent = `${employees.length} employees`;
            }
        } else {
            tbody.innerHTML = '<tr><td colspan="6" class="loading">No employees found</td></tr>';
            if (countElement) {
                countElement.textContent = '0 employees';
            }
        }
    } catch (error) {
        console.error('Error loading employees:', error);
        const tbody = document.getElementById('employeesTableBody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="6" class="loading" style="color: red;">Error loading employees</td></tr>';
        }
    }
}

async function enrichEmployeesWithBranchNames(employees) {
    try {
        const branchesResponse = await api.getBranches();
        if (branchesResponse.success && branchesResponse.data) {
            const branches = branchesResponse.data;
            const branchMap = {};
            branches.forEach(branch => {
                branchMap[branch.BranchID] = branch.BranchName;
            });
            
            employees.forEach(employee => {
                employee.BranchName = employee.BranchID ? (branchMap[employee.BranchID] || 'N/A') : 'N/A';
            });
        }
    } catch (error) {
        console.error('Error loading branch names:', error);
        employees.forEach(employee => {
            employee.BranchName = employee.BranchID ? 'N/A' : 'N/A';
        });
    }
}

function displayEmployeesTable(employees) {
    const tbody = document.getElementById('employeesTableBody');
    
    if (!tbody) {
        console.error('Employees table body not found');
        return;
    }
    
    if (!employees || employees.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No employees found</td></tr>';
        return;
    }

    tbody.innerHTML = employees.map(employee => {
        const fullName = `${employee.FirstName || ''} ${employee.LastName || ''}`.trim() || 'N/A';
        return `
            <tr>
                <td><strong>${fullName}</strong></td>
                <td>${employee.Email || '-'}</td>
                <td>${employee.Position || '-'}</td>
                <td>${employee.BranchName || 'N/A'}</td>
                <td>${employee.DateHired ? formatDate(employee.DateHired) : '-'}</td>
                <td>
                    <button class="btn-icon" onclick="viewEmployee('${employee.EmployeeID}')" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon" onclick="editEmployee('${employee.EmployeeID}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="deleteEmployee('${employee.EmployeeID}')" title="Delete" style="color: var(--danger);">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function loadBranchesForEmployeesFilter() {
    try {
        const select = document.getElementById('employeesBranchFilter');
        if (!select) {
            return; // Element doesn't exist yet
        }

        // Clear existing options except "All Branches"
        while (select.children.length > 1) {
            select.removeChild(select.lastChild);
        }

        const response = await api.getBranches();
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

window.filterEmployees = function() {
    loadEmployeesData();
}

window.refreshEmployees = function() {
    loadEmployeesData();
}

window.viewEmployee = async function(employeeId) {
    try {
        const [employeeRes, salesRes] = await Promise.all([
            api.getEmployee(employeeId),
            api.getSalesOrders({ employee_id: employeeId })
        ]);

        if (employeeRes.success && employeeRes.data) {
            const employee = employeeRes.data;
            const sales = salesRes.success ? salesRes.data : [];
            
            // Get branch name
            let branchName = 'N/A';
            if (employee.BranchID) {
                const branchRes = await api.getById('branches', employee.BranchID);
                if (branchRes.success && branchRes.data) {
                    branchName = branchRes.data.BranchName;
                }
            }
            
            const totalSales = sales.reduce((sum, order) => sum + (parseFloat(order.TotalAmount) || 0), 0);
            const averageSale = sales.length > 0 ? totalSales / sales.length : 0;

            const modalContent = `
                <h2>Employee Details</h2>
                <div class="order-details">
                    <div class="detail-row">
                        <strong>Employee ID:</strong> ${employee.EmployeeID}
                    </div>
                    <div class="detail-row">
                        <strong>Name:</strong> ${employee.FirstName || ''} ${employee.LastName || ''}
                    </div>
                    <div class="detail-row">
                        <strong>Email:</strong> ${employee.Email || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Position:</strong> ${employee.Position || 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Branch:</strong> ${branchName}
                    </div>
                    <div class="detail-row">
                        <strong>Date Hired:</strong> ${employee.DateHired ? formatDate(employee.DateHired) : 'N/A'}
                    </div>
                    <div class="detail-row">
                        <strong>Total Sales:</strong> ${sales.length} orders
                    </div>
                    <div class="detail-row">
                        <strong>Total Revenue:</strong> <span style="font-size: 1.2em; color: var(--success);">${formatCurrency(totalSales)}</span>
                    </div>
                    <div class="detail-row">
                        <strong>Average Sale:</strong> ${formatCurrency(averageSale)}
                    </div>
                </div>

                ${sales.length > 0 ? `
                    <h3 style="margin-top: 1.5rem;">Sales History</h3>
                    <div style="max-height: 400px; overflow-y: auto;">
                        <table style="width: 100%; margin-top: 1rem;">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Date</th>
                                    <th>Customer</th>
                                    <th>Amount</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${sales.map(order => `
                                    <tr>
                                        <td>${order.SalesOrderID.substring(0, 8)}...</td>
                                        <td>${formatDate(order.OrderDate)}</td>
                                        <td>${order.CustomerFirstName || ''} ${order.CustomerLastName || ''}</td>
                                        <td><strong>${formatCurrency(order.TotalAmount || 0)}</strong></td>
                                        <td>
                                            <button class="btn-icon" onclick="viewOrderFromEmployee('${order.SalesOrderID}')" title="View Order">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                ` : '<p style="margin-top: 1.5rem; color: var(--text-light);">No sales yet</p>'}
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error viewing employee:', error);
        alert('Error loading employee details');
    }
}

window.viewOrderFromEmployee = async function(orderId) {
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

window.showCreateEmployeeModal = async function() {
    try {
        const branchesRes = await api.getBranches();
        const branches = branchesRes.success ? branchesRes.data : [];

        const modalContent = `
            <h2>Create New Employee</h2>
            <form id="createEmployeeForm" onsubmit="createEmployee(event)">
                <div class="form-group">
                    <label>First Name *</label>
                    <input type="text" id="employeeFirstName" placeholder="First name" required>
                </div>
                <div class="form-group">
                    <label>Last Name *</label>
                    <input type="text" id="employeeLastName" placeholder="Last name" required>
                </div>
                <div class="form-group">
                    <label>Email *</label>
                    <input type="email" id="employeeEmail" placeholder="email@example.com" required>
                </div>
                <div class="form-group">
                    <label>Password *</label>
                    <input type="password" id="employeePassword" placeholder="Password" required>
                    <small style="color: var(--text-light);">Minimum 6 characters</small>
                </div>
                <div class="form-group">
                    <label>Position</label>
                    <input type="text" id="employeePosition" placeholder="e.g., Cashier, Manager">
                </div>
                <div class="form-group">
                    <label>Branch</label>
                    <select id="employeeBranch">
                        <option value="">No Branch</option>
                        ${branches.map(b => `<option value="${b.BranchID}">${b.BranchName}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Date Hired</label>
                    <input type="date" id="employeeDateHired" value="${new Date().toISOString().split('T')[0]}">
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Create Employee</button>
                </div>
            </form>
        `;
        showModal(modalContent);
    } catch (error) {
        console.error('Error loading form data:', error);
        alert('Error loading form data');
    }
}

// Simple password hashing function (using a basic approach)
// Note: In production, this should be done on the backend
function hashPassword(password) {
    // Simple hash - in production, use proper hashing on backend
    // For now, we'll use a simple approach that the backend can verify
    // The backend should hash passwords properly with password_hash()
    return btoa(password); // Base64 encoding as a simple hash (backend should use proper hashing)
}

window.createEmployee = async function(event) {
    event.preventDefault();
    
    const firstName = document.getElementById('employeeFirstName').value;
    const lastName = document.getElementById('employeeLastName').value;
    const email = document.getElementById('employeeEmail').value;
    const password = document.getElementById('employeePassword').value;
    const position = document.getElementById('employeePosition').value;
    const branchId = document.getElementById('employeeBranch').value;
    const dateHired = document.getElementById('employeeDateHired').value;

    if (password.length < 6) {
        alert('Password must be at least 6 characters long');
        return;
    }

    // Hash password - using simple base64 for now
    // In production, backend should handle proper password hashing
    const passwordHash = btoa(password);

    try {
        const response = await api.createEmployee({
            FirstName: firstName,
            LastName: lastName,
            Email: email,
            PasswordHash: passwordHash,
            Position: position || null,
            BranchID: branchId || null,
            DateHired: dateHired || null
        });

        if (response.success) {
            alert('Employee created successfully!');
            closeModal();
            loadEmployeesData();
        } else {
            alert(response.message || 'Failed to create employee');
        }
    } catch (error) {
        console.error('Error creating employee:', error);
        alert('Error creating employee: ' + (error.message || 'Unknown error'));
    }
}

window.editEmployee = async function(employeeId) {
    try {
        const [employeeRes, branchesRes] = await Promise.all([
            api.getEmployee(employeeId),
            api.getBranches()
        ]);

        if (employeeRes.success && employeeRes.data) {
            const employee = employeeRes.data;
            const branches = branchesRes.success ? branchesRes.data : [];

            const modalContent = `
                <h2>Edit Employee</h2>
                <form id="editEmployeeForm" onsubmit="updateEmployee(event, '${employeeId}')">
                    <div class="form-group">
                        <label>First Name *</label>
                        <input type="text" id="editEmployeeFirstName" value="${employee.FirstName || ''}" placeholder="First name" required>
                    </div>
                    <div class="form-group">
                        <label>Last Name *</label>
                        <input type="text" id="editEmployeeLastName" value="${employee.LastName || ''}" placeholder="Last name" required>
                    </div>
                    <div class="form-group">
                        <label>Email *</label>
                        <input type="email" id="editEmployeeEmail" value="${employee.Email || ''}" placeholder="email@example.com" required>
                    </div>
                    <div class="form-group">
                        <label>New Password</label>
                        <input type="password" id="editEmployeePassword" placeholder="Leave blank to keep current password">
                        <small style="color: var(--text-light);">Leave blank to keep current password. Minimum 6 characters if changing.</small>
                    </div>
                    <div class="form-group">
                        <label>Position</label>
                        <input type="text" id="editEmployeePosition" value="${employee.Position || ''}" placeholder="e.g., Cashier, Manager">
                    </div>
                    <div class="form-group">
                        <label>Branch</label>
                        <select id="editEmployeeBranch">
                            <option value="">No Branch</option>
                            ${branches.map(b => `<option value="${b.BranchID}" ${b.BranchID === employee.BranchID ? 'selected' : ''}>${b.BranchName}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Date Hired</label>
                        <input type="date" id="editEmployeeDateHired" value="${employee.DateHired || ''}">
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Employee</button>
                    </div>
                </form>
            `;
            showModal(modalContent);
        }
    } catch (error) {
        console.error('Error loading employee:', error);
        alert('Error loading employee data');
    }
}

window.updateEmployee = async function(event, employeeId) {
    event.preventDefault();
    
    const firstName = document.getElementById('editEmployeeFirstName').value;
    const lastName = document.getElementById('editEmployeeLastName').value;
    const email = document.getElementById('editEmployeeEmail').value;
    const password = document.getElementById('editEmployeePassword').value;
    const position = document.getElementById('editEmployeePosition').value;
    const branchId = document.getElementById('editEmployeeBranch').value;
    const dateHired = document.getElementById('editEmployeeDateHired').value;

    const updateData = {
        FirstName: firstName,
        LastName: lastName,
        Email: email,
        Position: position || null,
        BranchID: branchId || null,
        DateHired: dateHired || null
    };

    // Only update password if provided
    if (password) {
        if (password.length < 6) {
            alert('Password must be at least 6 characters long');
            return;
        }
        updateData.PasswordHash = btoa(password);
    }

    try {
        const response = await api.updateEmployee(employeeId, updateData);

        if (response.success) {
            alert('Employee updated successfully!');
            closeModal();
            loadEmployeesData();
        } else {
            alert(response.message || 'Failed to update employee');
        }
    } catch (error) {
        console.error('Error updating employee:', error);
        alert('Error updating employee: ' + (error.message || 'Unknown error'));
    }
}

window.deleteEmployee = async function(employeeId) {
    if (!confirm('Are you sure you want to delete this employee? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await api.deleteEmployee(employeeId);
        if (response.success) {
            alert('Employee deleted successfully!');
            loadEmployeesData();
        } else {
            alert(response.message || 'Failed to delete employee');
        }
    } catch (error) {
        console.error('Error deleting employee:', error);
        alert('Error deleting employee: ' + (error.message || 'Unknown error'));
    }
}

