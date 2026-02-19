// API Client for POS Desktop App
const API_BASE = 'http://localhost:8000/api';

class POSAPI {
    async request(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        if (config.body && typeof config.body === 'object') {
            config.body = JSON.stringify(config.body);
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Authentication
    async login(email, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: { Email: email, PasswordHash: password }
        });
    }

    // Layout Pages
    async getLayoutPages(branchId = null) {
        const params = branchId ? { branch_id: branchId } : {};
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/layout-pages${queryString ? '?' + queryString : ''}`);
    }

    async getLayoutButtons(pageId) {
        return this.request(`/layout-buttons?page_id=${pageId}`);
    }

    // Products
    async getProducts(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/products${queryString ? '?' + queryString : ''}`);
    }

    async getProduct(id) {
        return this.request(`/products/${id}`);
    }

    // Customers
    async getCustomers() {
        return this.request('/customers');
    }

    async createCustomer(data) {
        return this.request('/customers', {
            method: 'POST',
            body: data
        });
    }

    // Sales Orders
    async getSalesOrders(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/sales-orders${queryString ? '?' + queryString : ''}`);
    }

    async getSalesOrder(id) {
        return this.request(`/sales-orders/${id}`);
    }

    async createSalesOrder(data) {
        return this.request('/sales-orders', {
            method: 'POST',
            body: data
        });
    }

    async voidSalesOrder(id, reason = '') {
        return this.request(`/sales-orders/${id}/void`, {
            method: 'POST',
            body: { reason }
        });
    }

    // Payments
    async getPayments(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/payments${queryString ? '?' + queryString : ''}`);
    }

    async createPayment(data) {
        return this.request('/payments', {
            method: 'POST',
            body: data
        });
    }

    async refundPayment(paymentId, amount, reason = '') {
        return this.request(`/payments/${paymentId}/refund`, {
            method: 'POST',
            body: { amount, reason }
        });
    }

    // Branches
    async getBranches() {
        return this.request('/branches');
    }

    // Employees
    async getEmployees(branchId = null) {
        const params = branchId ? { branch_id: branchId } : {};
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/employees${queryString ? '?' + queryString : ''}`);
    }
}

const api = new POSAPI();

