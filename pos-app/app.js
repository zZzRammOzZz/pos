// POS Desktop Application - Main Logic
let currentBranch = null;
let currentCashier = null;
let currentLayoutPage = null;
let layoutButtons = [];
let products = [];
let cart = [];
let selectedPaymentMethod = null;
let selectedCustomer = null;
let loggedInEmployee = null;
let recentSales = [];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    checkAuthentication();
});

// Check if user is authenticated
function checkAuthentication() {
    const token = localStorage.getItem('pos_auth_token') || sessionStorage.getItem('pos_auth_token');
    const employeeData = localStorage.getItem('pos_employee_data') || sessionStorage.getItem('pos_employee_data');
    
    if (token && employeeData) {
        try {
            loggedInEmployee = JSON.parse(employeeData);
            currentCashier = loggedInEmployee;
            showPOSApp();
        } catch (error) {
            console.error('Error parsing employee data:', error);
            showLoginPage();
        }
    } else {
        showLoginPage();
    }
}

// Show login page
function showLoginPage() {
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('posApp').style.display = 'none';
    
    // Reset login form state
    resetLoginForm();
    
    setupLoginForm();
}

// Reset login form to initial state
function resetLoginForm() {
    const loginForm = document.getElementById('loginForm');
    const loginButton = document.getElementById('loginButton');
    const errorMessage = document.getElementById('loginErrorMessage');
    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    
    if (loginForm) {
        loginForm.reset();
    }
    
    // Explicitly enable input fields
    if (emailInput) {
        emailInput.disabled = false;
        emailInput.readOnly = false;
        emailInput.value = '';
    }
    
    if (passwordInput) {
        passwordInput.disabled = false;
        passwordInput.readOnly = false;
        passwordInput.value = '';
        passwordInput.setAttribute('type', 'password');
    }
    
    if (loginButton) {
        loginButton.disabled = false;
        const buttonText = loginButton.querySelector('.button-text');
        const buttonLoader = loginButton.querySelector('.button-loader');
        if (buttonText) buttonText.style.display = 'inline';
        if (buttonLoader) buttonLoader.style.display = 'none';
    }
    
    if (errorMessage) {
        errorMessage.style.display = 'none';
        errorMessage.textContent = '';
    }
    
    // Reset password toggle button
    const togglePassword = document.getElementById('togglePassword');
    if (togglePassword) {
        togglePassword.disabled = false;
        const icon = togglePassword.querySelector('i');
        if (icon) {
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    }
}

// Show main POS app
function showPOSApp() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('posApp').style.display = 'flex';
    initializeApp();
}

// Setup login form (only once)
let loginFormSetup = false;

function setupLoginForm() {
    if (loginFormSetup) return; // Already set up
    
    const loginForm = document.getElementById('loginForm');
    const togglePassword = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('loginPassword');
    const loginButton = document.getElementById('loginButton');
    const errorMessage = document.getElementById('loginErrorMessage');
    
    // Toggle password visibility
    togglePassword.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        const icon = togglePassword.querySelector('i');
        icon.classList.toggle('fa-eye');
        icon.classList.toggle('fa-eye-slash');
    });
    
    // Handle form submission
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        
        // Hide error message
        errorMessage.style.display = 'none';
        
        // Show loading state (but keep inputs enabled in case user wants to change them)
        loginButton.disabled = true;
        loginButton.querySelector('.button-text').style.display = 'none';
        loginButton.querySelector('.button-loader').style.display = 'inline-block';
        
        // Keep inputs enabled (don't disable them during loading)
        
        try {
            const response = await api.login(email, password);
            
            if (response.success && response.data) {
                const token = response.data.token;
                const employee = response.data.user;
                
                // Verify this is an employee (should always be true from API, but double-check)
                if (!employee.EmployeeID) {
                    throw new Error('Access denied. Only employees can use the POS system.');
                }
                
                // Store authentication
                sessionStorage.setItem('pos_auth_token', token);
                sessionStorage.setItem('pos_employee_data', JSON.stringify(employee));
                
                loggedInEmployee = employee;
                currentCashier = employee;
                
                // Show main app
                showPOSApp();
            } else {
                throw new Error('Invalid response from server');
            }
        } catch (error) {
            console.error('Login error:', error);
            errorMessage.textContent = error.message || 'Login failed. Please check your credentials.';
            errorMessage.style.display = 'block';
            
            // Reset button state
            loginButton.disabled = false;
            loginButton.querySelector('.button-text').style.display = 'inline';
            loginButton.querySelector('.button-loader').style.display = 'none';
        }
    });
    
    loginFormSetup = true;
}

// Permission Management
function hasPermission(permission) {
    if (!loggedInEmployee || !loggedInEmployee.Position) {
        return false;
    }
    
    const position = loggedInEmployee.Position.toLowerCase();
    
    // Admin and Manager have all permissions
    if (position === 'admin' || position === 'manager') {
        return true;
    }
    
    // Cashier permissions
    if (position === 'cashier') {
        // Cashiers can only do basic operations, no void/refund
        return permission === 'sell' || permission === 'view';
    }
    
    // Default: no permissions
    return false;
}

function canVoidOrRefund() {
    return hasPermission('void') || hasPermission('refund');
}

async function initializeApp() {
    updateTime();
    setInterval(updateTime, 1000);
    
    // Setup event listeners first
    setupEventListeners();
    
    // Load customers (not branch-specific)
    await loadCustomers();
    
    // Load branches (this will automatically select first branch and load branch-specific data)
    await loadBranches();
    
    // Load recent sales
    await loadRecentSales();
    
    // Update UI based on permissions
    updateUIForPermissions();
}

function updateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { hour12: false });
    document.getElementById('posTime').textContent = timeString;
}

function setupEventListeners() {
    // Branch selector
    document.getElementById('branchSelector').addEventListener('change', handleBranchChange);
    
    // Layout selector
    document.getElementById('layoutSelector').addEventListener('change', handleLayoutChange);
    document.getElementById('refreshLayoutBtn').addEventListener('click', loadLayoutPages);
    
    // Cart controls
    document.getElementById('clearCartBtn').addEventListener('click', clearCart);
    document.getElementById('checkoutBtn').addEventListener('click', handleCheckout);
    
    // Payment methods
    document.querySelectorAll('.payment-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.payment-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedPaymentMethod = btn.dataset.method;
            updateCheckoutButton();
        });
    });
    
    // Customer selector
    document.getElementById('customerSelect').addEventListener('change', (e) => {
        selectedCustomer = e.target.value || null;
    });
    document.getElementById('addCustomerBtn').addEventListener('click', showAddCustomerModal);
    
    // Recent sales refresh
    const refreshSalesBtn = document.getElementById('refreshSalesBtn');
    if (refreshSalesBtn) {
        refreshSalesBtn.addEventListener('click', loadRecentSales);
    }
    
    // Header buttons
    document.getElementById('dailyReportBtn').addEventListener('click', showDailyReport);
    document.getElementById('settingsBtn').addEventListener('click', showSettingsModal);
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
}

// Branch Management
let allBranches = [];

async function loadBranches() {
    try {
        const response = await api.getBranches();
        const selector = document.getElementById('branchSelector');
        
        selector.innerHTML = '<option value="">Select Branch</option>';
        allBranches = [];
        
        if (response.success && response.data) {
            allBranches = response.data;
            response.data.forEach(branch => {
                const option = document.createElement('option');
                option.value = branch.BranchID;
                option.textContent = branch.BranchName || 'Branch';
                selector.appendChild(option);
            });
            
            // Set first branch as default if available
            // This will trigger handleBranchChange via the change event
            if (response.data.length > 0) {
                selector.value = response.data[0].BranchID;
                // Manually trigger the change to load branch data
                const event = new Event('change');
                selector.dispatchEvent(event);
            }
        }
    } catch (error) {
        console.error('Error loading branches:', error);
        showError('Failed to load branches');
    }
}

async function handleBranchChange(e) {
    const branchId = e.target.value;
    if (!branchId) {
        currentBranch = null;
        clearBranchData();
        return;
    }
    
    currentBranch = allBranches.find(b => b.BranchID === branchId);
    if (currentBranch) {
        await onBranchChanged();
    }
}

async function onBranchChanged() {
    // Clear cart when changing branches
    if (cart.length > 0) {
        if (confirm('Changing branch will clear your cart. Continue?')) {
            cart = [];
            updateCartDisplay();
            updateCheckoutButton();
        } else {
            // Revert branch selection
            const selector = document.getElementById('branchSelector');
            selector.value = currentBranch ? currentBranch.BranchID : '';
            return;
        }
    }
    
    // Clear layout
    currentLayoutPage = null;
    layoutButtons = [];
    products = [];
    document.getElementById('layoutSelector').value = '';
    clearLayoutButtons();
    
    // Reset payment method and customer
    selectedPaymentMethod = null;
    selectedCustomer = null;
    document.querySelectorAll('.payment-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('customerSelect').value = '';
    updateCheckoutButton();
    
    // Reload branch-specific data
    await loadEmployees();
    await loadLayoutPages();
    
    // Reload recent sales if user has permission
    if (canVoidOrRefund()) {
        await loadRecentSales();
    }
    
    // Update cashier display
    if (currentCashier) {
        document.getElementById('cashierName').textContent = 
            `${currentCashier.FirstName} ${currentCashier.LastName}`;
    } else if (loggedInEmployee) {
        document.getElementById('cashierName').textContent = 
            `${loggedInEmployee.FirstName} ${loggedInEmployee.LastName}`;
    } else {
        document.getElementById('cashierName').textContent = 'Cashier';
    }
}

function clearBranchData() {
    currentCashier = null;
    currentLayoutPage = null;
    layoutButtons = [];
    products = [];
    document.getElementById('layoutSelector').value = '';
    document.getElementById('cashierName').textContent = 'Cashier';
    clearLayoutButtons();
}

// Employee Management
async function loadEmployees() {
    try {
        const branchId = currentBranch ? currentBranch.BranchID : null;
        const response = await api.getEmployees(branchId);
        
        if (response.success && response.data && response.data.length > 0) {
            // Check if logged-in employee is in this branch's employee list
            if (loggedInEmployee && loggedInEmployee.EmployeeID) {
                const loggedInEmployeeInBranch = response.data.find(
                    emp => emp.EmployeeID === loggedInEmployee.EmployeeID
                );
                if (loggedInEmployeeInBranch) {
                    // Use logged-in employee as cashier
                    currentCashier = loggedInEmployeeInBranch;
                } else {
                    // Logged-in employee not in this branch, use first employee
                    currentCashier = response.data[0];
                    console.warn('Logged-in employee not found in this branch, using first employee');
                }
            } else {
                // No logged-in employee, use first employee as default cashier
                currentCashier = response.data[0];
            }
        } else {
            // If no employees in branch, use logged-in employee if available
            if (loggedInEmployee) {
                currentCashier = loggedInEmployee;
            } else {
                currentCashier = null;
                console.warn('No employees found for this branch');
            }
        }
    } catch (error) {
        console.error('Error loading employees:', error);
        // Fallback to logged-in employee if available
        if (loggedInEmployee) {
            currentCashier = loggedInEmployee;
        } else {
            currentCashier = null;
        }
    }
}

// Layout Management
async function loadLayoutPages() {
    try {
        const selector = document.getElementById('layoutSelector');
        const branchId = currentBranch ? currentBranch.BranchID : null;
        
        const response = await api.getLayoutPages(branchId);
        
        selector.innerHTML = '<option value="">Select Layout Page</option>';
        
        if (response.success && response.data) {
            response.data.forEach(page => {
                const option = document.createElement('option');
                option.value = page.PageID;
                option.textContent = page.PageName;
                selector.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading layout pages:', error);
        showError('Failed to load layout pages');
    }
}

async function handleLayoutChange(e) {
    const pageId = e.target.value;
    if (!pageId) {
        clearLayoutButtons();
        return;
    }
    
    currentLayoutPage = pageId;
    await loadLayoutButtons(pageId);
}

async function loadLayoutButtons(pageId) {
    try {
        const response = await api.getLayoutButtons(pageId);
        
        if (response.success && response.data) {
            layoutButtons = response.data;
            await loadProductsForButtons();
            renderLayoutButtons();
        }
    } catch (error) {
        console.error('Error loading layout buttons:', error);
        showError('Failed to load layout buttons');
    }
}

async function loadProductsForButtons() {
    try {
        const productIds = layoutButtons.map(btn => btn.ProductID).filter(Boolean);
        if (productIds.length === 0) {
            products = [];
            return;
        }
        
        // Load all products and filter
        const response = await api.getProducts();
        if (response.success && response.data) {
            products = response.data.filter(p => productIds.includes(p.ProductID));
        }
    } catch (error) {
        console.error('Error loading products:', error);
        products = [];
    }
}

function renderLayoutButtons() {
    const container = document.getElementById('buttonsContainer');
    container.innerHTML = '';
    
    if (layoutButtons.length === 0) {
        container.innerHTML = `
            <div class="pos-loading-message">
                <i class="fas fa-info-circle"></i>
                <p>No buttons configured for this layout</p>
            </div>
        `;
        return;
    }
    
    layoutButtons.forEach(button => {
        const product = products.find(p => p.ProductID === button.ProductID);
        if (!product) return;
        
        const buttonEl = createProductButton(product, button);
        container.appendChild(buttonEl);
    });
}

function createProductButton(product, buttonConfig) {
    const button = document.createElement('div');
    button.className = 'pos-product-button';
    button.style.left = `${buttonConfig.X}px`;
    button.style.top = `${buttonConfig.Y}px`;
    button.style.width = `${buttonConfig.Width}px`;
    button.style.height = `${buttonConfig.Height}px`;
    
    if (buttonConfig.Color) {
        button.style.background = buttonConfig.Color;
    }
    
    // Get product name from SalesItem
    const productName = product.ItemName || product.SKU || 'Product';
    const price = product.SellingPrice || product.UnitPrice || 0;
    
    button.innerHTML = `
        <div class="pos-product-button-name">${productName}</div>
        <div class="pos-product-button-price">$${parseFloat(price).toFixed(2)}</div>
    `;
    
    button.addEventListener('click', () => {
        addToCart(product);
    });
    
    return button;
}

function clearLayoutButtons() {
    const container = document.getElementById('buttonsContainer');
    container.innerHTML = `
        <div class="pos-loading-message">
            <i class="fas fa-mouse-pointer"></i>
            <p>Select a layout page to start</p>
        </div>
    `;
}

// Cart Management
function addToCart(product) {
    const existingItem = cart.find(item => item.ProductID === product.ProductID);
    
    if (existingItem) {
        existingItem.Quantity += 1;
    } else {
        cart.push({
            ProductID: product.ProductID,
            SKU: product.SKU,
            ItemName: product.ItemName || product.SKU,
            UnitPrice: product.SellingPrice || product.UnitPrice || 0,
            Quantity: 1
        });
    }
    
    updateCartDisplay();
    updateCheckoutButton();
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.ProductID !== productId);
    updateCartDisplay();
    updateCheckoutButton();
}

function updateQuantity(productId, change) {
    const item = cart.find(item => item.ProductID === productId);
    if (!item) return;
    
    item.Quantity += change;
    if (item.Quantity <= 0) {
        removeFromCart(productId);
    } else {
        updateCartDisplay();
        updateCheckoutButton();
    }
}

function clearCart() {
    if (cart.length === 0) return;
    
    if (confirm('Are you sure you want to clear the cart?')) {
        cart = [];
        updateCartDisplay();
        updateCheckoutButton();
    }
}

function updateCartDisplay() {
    const cartItemsEl = document.getElementById('cartItems');
    const cartSummaryEl = document.getElementById('cartSummary');
    
    if (cart.length === 0) {
        cartItemsEl.innerHTML = `
            <div class="cart-empty">
                <i class="fas fa-shopping-cart"></i>
                <p>Cart is empty</p>
                <small>Add products to start a sale</small>
            </div>
        `;
        cartSummaryEl.style.display = 'none';
        return;
    }
    
    cartSummaryEl.style.display = 'block';
    
    let subtotal = 0;
    cartItemsEl.innerHTML = cart.map(item => {
        const itemTotal = item.UnitPrice * item.Quantity;
        subtotal += itemTotal;
        
        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.ItemName}</div>
                    <div class="cart-item-details">${item.SKU} • $${parseFloat(item.UnitPrice).toFixed(2)} each</div>
                </div>
                <div class="cart-item-controls">
                    <div class="cart-item-quantity">
                        <button class="quantity-btn" onclick="updateQuantity('${item.ProductID}', -1)">
                            <i class="fas fa-minus"></i>
                        </button>
                        <input type="number" class="quantity-input" value="${item.Quantity}" 
                               min="1" onchange="setQuantity('${item.ProductID}', this.value)">
                        <button class="quantity-btn" onclick="updateQuantity('${item.ProductID}', 1)">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                    <div class="cart-item-price">$${itemTotal.toFixed(2)}</div>
                    <button class="cart-item-remove" onclick="removeFromCart('${item.ProductID}')">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    // Calculate totals
    const tax = subtotal * 0.1; // 10% tax (adjust as needed)
    const total = subtotal + tax;
    
    document.getElementById('cartSubtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('cartTax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('cartTotal').textContent = `$${total.toFixed(2)}`;
}

function setQuantity(productId, quantity) {
    const qty = parseInt(quantity);
    if (isNaN(qty) || qty < 1) return;
    
    const item = cart.find(item => item.ProductID === productId);
    if (item) {
        item.Quantity = qty;
        updateCartDisplay();
        updateCheckoutButton();
    }
}

function updateCheckoutButton() {
    const checkoutBtn = document.getElementById('checkoutBtn');
    const hasItems = cart.length > 0;
    const hasPayment = selectedPaymentMethod !== null;
    
    checkoutBtn.disabled = !(hasItems && hasPayment);
}

// Customer Management
async function loadCustomers() {
    try {
        const response = await api.getCustomers();
        const select = document.getElementById('customerSelect');
        
        select.innerHTML = '<option value="">Walk-in Customer</option>';
        
        if (response.success && response.data) {
            response.data.forEach(customer => {
                const option = document.createElement('option');
                option.value = customer.CustomerID;
                option.textContent = `${customer.FirstName} ${customer.LastName}`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading customers:', error);
    }
}

function showAddCustomerModal() {
    const modal = document.getElementById('modal');
    const content = document.getElementById('modalContent');
    
    content.innerHTML = `
        <h2>Add New Customer</h2>
        <form id="addCustomerForm">
            <div class="form-group">
                <label>First Name *</label>
                <input type="text" id="customerFirstName" required>
            </div>
            <div class="form-group">
                <label>Last Name *</label>
                <input type="text" id="customerLastName" required>
            </div>
            <div class="form-group">
                <label>Email</label>
                <input type="email" id="customerEmail">
            </div>
            <div class="form-group">
                <label>Phone</label>
                <input type="tel" id="customerPhone">
            </div>
            <div class="modal-actions">
                <button type="button" class="modal-btn modal-btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="modal-btn modal-btn-primary">Add Customer</button>
            </div>
        </form>
    `;
    
    modal.classList.add('active');
    
    document.getElementById('addCustomerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await createCustomer();
    });
}

async function createCustomer() {
    try {
        const firstName = document.getElementById('customerFirstName').value;
        const lastName = document.getElementById('customerLastName').value;
        const email = document.getElementById('customerEmail').value;
        const phone = document.getElementById('customerPhone').value;
        
        const customerData = {
            FirstName: firstName,
            LastName: lastName,
            Email: email || null,
            Phone: phone || null
        };
        
        const response = await api.createCustomer(customerData);
        
        if (response.success) {
            showSuccess('Customer added successfully!');
            closeModal();
            await loadCustomers();
            if (response.data && response.data.CustomerID) {
                document.getElementById('customerSelect').value = response.data.CustomerID;
                selectedCustomer = response.data.CustomerID;
            }
        }
    } catch (error) {
        console.error('Error creating customer:', error);
        showError('Failed to create customer');
    }
}

// Checkout and Payment
async function handleCheckout() {
    if (cart.length === 0 || !selectedPaymentMethod) {
        showError('Please add items to cart and select a payment method');
        return;
    }
    
    if (!currentBranch) {
        showError('No branch selected');
        return;
    }
    
    try {
        // Validate required fields
        const employeeId = (currentCashier && currentCashier.EmployeeID) || 
                          (loggedInEmployee && loggedInEmployee.EmployeeID);
        
        if (!employeeId) {
            showError('No employee assigned. Please log in again.');
            return;
        }
        
        // Create sales order
        const orderData = {
            BranchID: currentBranch.BranchID,
            CustomerID: selectedCustomer || null,
            EmployeeID: employeeId,
            OrderDate: new Date().toISOString().slice(0, 19).replace('T', ' '),
            Status: 'Completed',
            details: cart.map(item => ({
                ProductID: item.ProductID,
                Quantity: item.Quantity,
                UnitPrice: item.UnitPrice
            }))
        };
        
        const orderResponse = await api.createSalesOrder(orderData);
        
        if (!orderResponse.success) {
            throw new Error(orderResponse.message || 'Failed to create order');
        }
        
        const salesOrderId = orderResponse.data.SalesOrderID;
        
        // Calculate total
        const subtotal = cart.reduce((sum, item) => sum + (item.UnitPrice * item.Quantity), 0);
        const tax = subtotal * 0.1;
        const total = subtotal + tax;
        
        // Create payment
        const paymentData = {
            SalesOrderID: salesOrderId,
            Amount: total,
            PaymentMethod: selectedPaymentMethod,
            PaymentDate: new Date().toISOString().slice(0, 19).replace('T', ' ')
        };
        
        const paymentResponse = await api.createPayment(paymentData);
        
        if (!paymentResponse.success) {
            throw new Error(paymentResponse.message || 'Failed to create payment');
        }
        
        // Success - show receipt and clear cart
        showSuccess('Sale completed successfully!');
        await showReceipt(orderResponse.data, paymentResponse.data, total);
        
        // Clear cart and reset
        cart = [];
        selectedPaymentMethod = null;
        document.querySelectorAll('.payment-btn').forEach(b => b.classList.remove('active'));
        document.getElementById('customerSelect').value = '';
        selectedCustomer = null;
        updateCartDisplay();
        updateCheckoutButton();
        
        // Reload recent sales if user has permission
        if (canVoidOrRefund()) {
            await loadRecentSales();
        }
        
    } catch (error) {
        console.error('Checkout error:', error);
        showError(error.message || 'Failed to complete checkout');
    }
}

// Update UI based on permissions
function updateUIForPermissions() {
    const recentSalesSection = document.getElementById('recentSalesSection');
    
    if (canVoidOrRefund()) {
        if (recentSalesSection) {
            recentSalesSection.style.display = 'block';
        }
    } else {
        if (recentSalesSection) {
            recentSalesSection.style.display = 'none';
        }
    }
}

// Load Recent Sales
async function loadRecentSales() {
    if (!canVoidOrRefund()) {
        return; // Only managers/admins can see this
    }
    
    try {
        const branchId = currentBranch ? currentBranch.BranchID : null;
        const params = branchId ? { branch_id: branchId } : {};
        
        // Get last 20 sales orders
        const response = await api.getSalesOrders(params);
        
        if (response.success && response.data) {
            recentSales = response.data.slice(0, 20); // Get last 20
            displayRecentSales();
        }
    } catch (error) {
        console.error('Error loading recent sales:', error);
    }
}

// Display Recent Sales
function displayRecentSales() {
    const container = document.getElementById('recentSalesList');
    if (!container) return;
    
    if (recentSales.length === 0) {
        container.innerHTML = `
            <div class="recent-sales-empty">
                <i class="fas fa-receipt"></i>
                <p>No recent sales</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = recentSales.map(sale => {
        const date = new Date(sale.OrderDate);
        const dateStr = date.toLocaleDateString();
        const timeStr = date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
        const customerName = sale.CustomerFirstName && sale.CustomerLastName 
            ? `${sale.CustomerFirstName} ${sale.CustomerLastName}` 
            : 'Walk-in';
        const orderIdShort = sale.SalesOrderID.substring(0, 8);
        // Check if order is voided (TotalAmount is negative or Status is 'Voided')
        const isVoided = (sale.Status === 'Voided') || (parseFloat(sale.TotalAmount || 0) < 0);
        
        return `
            <div class="recent-sale-item ${isVoided ? 'voided' : ''}" data-order-id="${sale.SalesOrderID}">
                <div class="sale-item-header">
                    <div class="sale-item-info">
                        <span class="sale-order-id">#${orderIdShort}</span>
                        <span class="sale-date">${dateStr} ${timeStr}</span>
                    </div>
                    <div class="sale-item-amount">$${Math.abs(parseFloat(sale.TotalAmount || 0)).toFixed(2)}</div>
                </div>
                <div class="sale-item-details">
                    <span class="sale-customer">${customerName}</span>
                    <span class="sale-items">${sale.item_count || 0} items</span>
                </div>
                ${!isVoided ? `
                    <div class="sale-item-actions">
                        <button class="btn-void" onclick="handleVoidSale('${sale.SalesOrderID}')" title="Void Sale">
                            <i class="fas fa-ban"></i> Void
                        </button>
                        <button class="btn-refund" onclick="handleRefundSale('${sale.SalesOrderID}')" title="Refund">
                            <i class="fas fa-undo"></i> Refund
                        </button>
                    </div>
                ` : `
                    <div class="sale-item-status voided-badge">
                        <i class="fas fa-ban"></i> Voided
                    </div>
                `}
            </div>
        `;
    }).join('');
}

// Handle Void Sale
window.handleVoidSale = async function(orderId) {
    if (!canVoidOrRefund()) {
        showError('You do not have permission to void sales');
        return;
    }
    
    showVoidModal(orderId);
}

function showVoidModal(orderId) {
    const modal = document.getElementById('modal');
    const content = document.getElementById('modalContent');
    
    content.innerHTML = `
        <div style="max-width: 500px;">
            <h2 style="margin-bottom: 1rem; color: white;">
                <i class="fas fa-ban" style="color: var(--danger);"></i> Void Sale
            </h2>
            <p style="color: #d1d5db; margin-bottom: 1.5rem;">
                Are you sure you want to void this sale? This action cannot be undone and will restore inventory.
            </p>
            <form id="voidForm" onsubmit="processVoid(event, '${orderId}')">
                <div class="form-group" style="margin-bottom: 1.5rem;">
                    <label style="color: white; margin-bottom: 0.5rem; display: block;">
                        Reason for voiding *
                    </label>
                    <textarea 
                        id="voidReason" 
                        required 
                        placeholder="Enter reason for voiding this sale..."
                        style="width: 100%; padding: 0.75rem; background: #2d2d2d; border: 2px solid rgba(79, 70, 229, 0.2); border-radius: 0.5rem; color: white; font-family: inherit; min-height: 100px; resize: vertical;"
                    ></textarea>
                </div>
                <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                    <button type="button" onclick="closeModal()" style="padding: 0.75rem 1.5rem; background: #3d3d3d; border: none; border-radius: 0.5rem; color: white; cursor: pointer;">
                        Cancel
                    </button>
                    <button type="submit" style="padding: 0.75rem 1.5rem; background: var(--danger); border: none; border-radius: 0.5rem; color: white; cursor: pointer; font-weight: 600;">
                        <i class="fas fa-ban"></i> Void Sale
                    </button>
                </div>
            </form>
        </div>
    `;
    
    modal.classList.add('active');
}

window.processVoid = async function(e, orderId) {
    e.preventDefault();
    
    const reason = document.getElementById('voidReason').value.trim();
    
    if (!reason) {
        showError('Please provide a reason for voiding');
        return;
    }
    
    try {
        const response = await api.voidSalesOrder(orderId, reason);
        
        if (response.success) {
            closeModal();
            showSuccess('Sale voided successfully');
            await loadRecentSales();
        } else {
            throw new Error(response.message || 'Failed to void sale');
        }
    } catch (error) {
        console.error('Error voiding sale:', error);
        showError(error.message || 'Failed to void sale');
    }
}

// Handle Refund Sale
window.handleRefundSale = async function(orderId) {
    if (!canVoidOrRefund()) {
        showError('You do not have permission to process refunds');
        return;
    }
    
    try {
        // Get order details
        const orderResponse = await api.getSalesOrder(orderId);
        
        if (!orderResponse.success || !orderResponse.data) {
            throw new Error('Order not found');
        }
        
        const order = orderResponse.data;
        const payments = order.payments || [];
        
        if (payments.length === 0) {
            showError('No payment found for this order');
            return;
        }
        
        // Show refund modal
        const payment = payments[0]; // Get first payment
        const refundAmount = parseFloat(payment.Amount);
        
        showRefundModal(payment.PaymentID, refundAmount, orderId);
    } catch (error) {
        console.error('Error loading order for refund:', error);
        showError(error.message || 'Failed to load order details');
    }
}

function showRefundModal(paymentId, refundAmount, orderId) {
    const modal = document.getElementById('modal');
    const content = document.getElementById('modalContent');
    
    content.innerHTML = `
        <div style="max-width: 500px;">
            <h2 style="margin-bottom: 1rem; color: white;">
                <i class="fas fa-undo" style="color: var(--warning);"></i> Process Refund
            </h2>
            <div style="background: #2d2d2d; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1.5rem;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <span style="color: #9ca3af;">Refund Amount:</span>
                    <span style="color: var(--warning); font-weight: 700; font-size: 1.25rem;">$${refundAmount.toFixed(2)}</span>
                </div>
                <p style="color: #9ca3af; font-size: 0.875rem; margin: 0;">
                    Full refund will restore inventory to stock.
                </p>
            </div>
            <form id="refundForm" onsubmit="processRefund(event, '${paymentId}', ${refundAmount})">
                <div class="form-group" style="margin-bottom: 1.5rem;">
                    <label style="color: white; margin-bottom: 0.5rem; display: block;">
                        Reason for refund *
                    </label>
                    <textarea 
                        id="refundReason" 
                        required 
                        placeholder="Enter reason for refund..."
                        style="width: 100%; padding: 0.75rem; background: #2d2d2d; border: 2px solid rgba(79, 70, 229, 0.2); border-radius: 0.5rem; color: white; font-family: inherit; min-height: 100px; resize: vertical;"
                    ></textarea>
                </div>
                <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                    <button type="button" onclick="closeModal()" style="padding: 0.75rem 1.5rem; background: #3d3d3d; border: none; border-radius: 0.5rem; color: white; cursor: pointer;">
                        Cancel
                    </button>
                    <button type="submit" style="padding: 0.75rem 1.5rem; background: var(--warning); border: none; border-radius: 0.5rem; color: white; cursor: pointer; font-weight: 600;">
                        <i class="fas fa-undo"></i> Process Refund
                    </button>
                </div>
            </form>
        </div>
    `;
    
    modal.classList.add('active');
}

window.processRefund = async function(e, paymentId, refundAmount) {
    e.preventDefault();
    
    const reason = document.getElementById('refundReason').value.trim();
    
    if (!reason) {
        showError('Please provide a reason for refund');
        return;
    }
    
    try {
        const refundResponse = await api.refundPayment(paymentId, refundAmount, reason);
        
        if (refundResponse.success) {
            closeModal();
            showSuccess('Refund processed successfully');
            await loadRecentSales();
        } else {
            throw new Error(refundResponse.message || 'Failed to process refund');
        }
    } catch (error) {
        console.error('Error processing refund:', error);
        showError(error.message || 'Failed to process refund');
    }
}

async function showReceipt(order, payment, total) {
    const modal = document.getElementById('modal');
    const content = document.getElementById('modalContent');
    
    const itemsHtml = cart.map(item => `
        <tr>
            <td>${item.ItemName}</td>
            <td>${item.Quantity}</td>
            <td>$${parseFloat(item.UnitPrice).toFixed(2)}</td>
            <td>$${(item.UnitPrice * item.Quantity).toFixed(2)}</td>
        </tr>
    `).join('');
    
    const subtotal = total / 1.1;
    const tax = total - subtotal;
    
    content.innerHTML = `
        <div style="text-align: center; margin-bottom: 1.5rem;">
            <h2>Receipt</h2>
            <p style="color: #9ca3af; font-size: 0.875rem;">Order #${order.SalesOrderID.substring(0, 8)}</p>
        </div>
        <div style="margin-bottom: 1.5rem;">
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="border-bottom: 1px solid #3d3d3d;">
                        <th style="text-align: left; padding: 0.5rem 0;">Item</th>
                        <th style="text-align: center; padding: 0.5rem 0;">Qty</th>
                        <th style="text-align: right; padding: 0.5rem 0;">Price</th>
                        <th style="text-align: right; padding: 0.5rem 0;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
            </table>
        </div>
        <div style="border-top: 2px solid #3d3d3d; padding-top: 1rem; margin-bottom: 1rem;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                <span>Subtotal:</span>
                <span>$${subtotal.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                <span>Tax:</span>
                <span>$${tax.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 1.25rem; font-weight: 700; color: var(--success); margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid #3d3d3d;">
                <span>Total:</span>
                <span>$${total.toFixed(2)}</span>
            </div>
        </div>
        <div style="margin-bottom: 1.5rem; padding: 1rem; background: #2d2d2d; border-radius: 0.5rem;">
            <div style="margin-bottom: 0.5rem;"><strong>Payment Method:</strong> ${selectedPaymentMethod}</div>
            <div><strong>Date:</strong> ${new Date().toLocaleString()}</div>
        </div>
        <div class="modal-actions">
            <button type="button" class="modal-btn modal-btn-secondary" onclick="closeModal()">Close</button>
            <button type="button" class="modal-btn modal-btn-primary" onclick="printReceipt()">
                <i class="fas fa-print"></i> Print Receipt
            </button>
        </div>
    `;
    
    modal.classList.add('active');
}

function printReceipt() {
    if (window.electronAPI) {
        window.electronAPI.printReceipt({}).then(() => {
            showSuccess('Receipt sent to printer');
        });
    } else {
        window.print();
    }
}

// Daily Sales Report
async function showDailyReport() {
    if (!loggedInEmployee || !loggedInEmployee.EmployeeID) {
        showError('Employee information not available');
        return;
    }
    
    const modal = document.getElementById('modal');
    const content = document.getElementById('modalContent');
    
    // Show loading state
    content.innerHTML = `
        <div style="text-align: center; padding: 2rem;">
            <i class="fas fa-spinner fa-spin" style="font-size: 2rem; color: var(--primary);"></i>
            <p style="color: white; margin-top: 1rem;">Loading daily sales report...</p>
        </div>
    `;
    modal.classList.add('active');
    
    try {
        // Get today's date
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        
        // Get all sales for this employee today
        const response = await api.getSalesOrders({ 
            employee_id: loggedInEmployee.EmployeeID 
        });
        
        if (!response.success || !response.data) {
            throw new Error('Failed to load sales data');
        }
        
        // Filter sales for today
        const todaySales = response.data.filter(order => {
            const orderDate = new Date(order.OrderDate);
            return orderDate.toISOString().split('T')[0] === todayStr && 
                   parseFloat(order.TotalAmount || 0) > 0; // Exclude voided orders
        });
        
        // Calculate statistics
        const totalSales = todaySales.length;
        const totalRevenue = todaySales.reduce((sum, order) => 
            sum + Math.abs(parseFloat(order.TotalAmount || 0)), 0
        );
        const averageSale = totalSales > 0 ? totalRevenue / totalSales : 0;
        
        // Get total items sold
        let totalItems = 0;
        for (const sale of todaySales) {
            totalItems += parseInt(sale.item_count || 0);
        }
        
        // Group by payment method
        const paymentMethods = {};
        for (const sale of todaySales) {
            // We need to get payment info for each sale
            try {
                const orderResponse = await api.getSalesOrder(sale.SalesOrderID);
                if (orderResponse.success && orderResponse.data && orderResponse.data.payments) {
                    const payment = orderResponse.data.payments[0];
                    if (payment) {
                        const method = payment.PaymentMethod || 'Unknown';
                        paymentMethods[method] = (paymentMethods[method] || 0) + 
                            Math.abs(parseFloat(payment.Amount || 0));
                    }
                }
            } catch (e) {
                // Skip if can't get payment info
            }
        }
        
        // Display report
        const paymentMethodsHtml = Object.entries(paymentMethods)
            .map(([method, amount]) => `
                <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid #3d3d3d;">
                    <span style="color: #d1d5db;">${method}</span>
                    <span style="color: var(--success); font-weight: 600;">$${amount.toFixed(2)}</span>
                </div>
            `).join('');
        
        content.innerHTML = `
            <div style="max-width: 700px;">
                <div style="text-align: center; margin-bottom: 2rem;">
                    <h2 style="color: white; margin-bottom: 0.5rem;">
                        <i class="fas fa-chart-line" style="color: var(--primary);"></i> Daily Sales Report
                    </h2>
                    <p style="color: #9ca3af; font-size: 0.9rem;">
                        ${loggedInEmployee.FirstName} ${loggedInEmployee.LastName} - ${today.toLocaleDateString('en-US', { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                        })}
                    </p>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-bottom: 2rem;">
                    <div style="background: #2d2d2d; padding: 1.5rem; border-radius: 0.5rem; border: 1px solid #3d3d3d;">
                        <div style="color: #9ca3af; font-size: 0.875rem; margin-bottom: 0.5rem;">Total Sales</div>
                        <div style="color: white; font-size: 2rem; font-weight: 700;">${totalSales}</div>
                    </div>
                    <div style="background: #2d2d2d; padding: 1.5rem; border-radius: 0.5rem; border: 1px solid #3d3d3d;">
                        <div style="color: #9ca3af; font-size: 0.875rem; margin-bottom: 0.5rem;">Total Revenue</div>
                        <div style="color: var(--success); font-size: 2rem; font-weight: 700;">$${totalRevenue.toFixed(2)}</div>
                    </div>
                    <div style="background: #2d2d2d; padding: 1.5rem; border-radius: 0.5rem; border: 1px solid #3d3d3d;">
                        <div style="color: #9ca3af; font-size: 0.875rem; margin-bottom: 0.5rem;">Average Sale</div>
                        <div style="color: white; font-size: 2rem; font-weight: 700;">$${averageSale.toFixed(2)}</div>
                    </div>
                    <div style="background: #2d2d2d; padding: 1.5rem; border-radius: 0.5rem; border: 1px solid #3d3d3d;">
                        <div style="color: #9ca3af; font-size: 0.875rem; margin-bottom: 0.5rem;">Items Sold</div>
                        <div style="color: white; font-size: 2rem; font-weight: 700;">${totalItems}</div>
                    </div>
                </div>
                
                ${paymentMethodsHtml ? `
                    <div style="background: #2d2d2d; padding: 1.5rem; border-radius: 0.5rem; border: 1px solid #3d3d3d; margin-bottom: 1.5rem;">
                        <h3 style="color: white; margin-bottom: 1rem; font-size: 1.1rem;">
                            <i class="fas fa-credit-card" style="color: var(--primary);"></i> Payment Methods
                        </h3>
                        ${paymentMethodsHtml}
                    </div>
                ` : ''}
                
                <div style="display: flex; justify-content: flex-end; gap: 1rem;">
                    <button type="button" onclick="closeModal()" style="padding: 0.75rem 1.5rem; background: #3d3d3d; border: none; border-radius: 0.5rem; color: white; cursor: pointer;">
                        Close
                    </button>
                    <button type="button" onclick="printDailyReport()" style="padding: 0.75rem 1.5rem; background: var(--primary); border: none; border-radius: 0.5rem; color: white; cursor: pointer; font-weight: 600;">
                        <i class="fas fa-print"></i> Print Report
                    </button>
                </div>
            </div>
        `;
        
    } catch (error) {
        console.error('Error loading daily report:', error);
        content.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <i class="fas fa-exclamation-triangle" style="font-size: 2rem; color: var(--danger); margin-bottom: 1rem;"></i>
                <p style="color: white;">Error loading daily sales report</p>
                <p style="color: #9ca3af; font-size: 0.875rem; margin-top: 0.5rem;">${error.message || 'Unknown error'}</p>
                <button type="button" onclick="closeModal()" style="margin-top: 1.5rem; padding: 0.75rem 1.5rem; background: #3d3d3d; border: none; border-radius: 0.5rem; color: white; cursor: pointer;">
                    Close
                </button>
            </div>
        `;
    }
}

window.printDailyReport = function() {
    if (window.electronAPI) {
        window.electronAPI.printReceipt({}).then(() => {
            showSuccess('Report sent to printer');
        });
    } else {
        window.print();
    }
}

// Settings and Utilities
function showSettingsModal() {
    const modal = document.getElementById('modal');
    const content = document.getElementById('modalContent');
    
    content.innerHTML = `
        <h2>Settings</h2>
        <div class="form-group">
            <label>API Base URL</label>
            <input type="text" id="apiBaseUrl" value="${API_BASE}" placeholder="http://localhost:8000/api">
        </div>
        <div class="form-group">
            <label>Tax Rate (%)</label>
            <input type="number" id="taxRate" value="10" min="0" max="100" step="0.1">
        </div>
        <div class="modal-actions">
            <button type="button" class="modal-btn modal-btn-secondary" onclick="closeModal()">Close</button>
            <button type="button" class="modal-btn modal-btn-primary" onclick="saveSettings()">Save Settings</button>
        </div>
    `;
    
    modal.classList.add('active');
}

function saveSettings() {
    // Save settings to localStorage
    const apiBaseUrl = document.getElementById('apiBaseUrl').value;
    const taxRate = document.getElementById('taxRate').value;
    
    localStorage.setItem('pos_api_base', apiBaseUrl);
    localStorage.setItem('pos_tax_rate', taxRate);
    
    showSuccess('Settings saved!');
    closeModal();
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear session data
        sessionStorage.removeItem('pos_auth_token');
        sessionStorage.removeItem('pos_employee_data');
        localStorage.removeItem('pos_auth_token');
        localStorage.removeItem('pos_employee_data');
        
        // Reset app state
        loggedInEmployee = null;
        currentCashier = null;
        currentBranch = null;
        cart = [];
        selectedPaymentMethod = null;
        selectedCustomer = null;
        recentSales = [];
        
        // Reset login form setup flag to allow re-setup
        loginFormSetup = false;
        
        // Show login page
        showLoginPage();
    }
}

function closeModal() {
    document.getElementById('modal').classList.remove('active');
}

function showSuccess(message) {
    // Simple alert for now - can be enhanced with toast notifications
    alert(message);
}

function showError(message) {
    alert('Error: ' + message);
}

// Make functions available globally
window.updateQuantity = updateQuantity;
window.setQuantity = setQuantity;
window.removeFromCart = removeFromCart;
window.closeModal = closeModal;
window.processVoid = processVoid;
window.processRefund = processRefund;
window.printReceipt = printReceipt;
window.saveSettings = saveSettings;

