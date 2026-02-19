// API Client for POS System
const API_BASE = '/api';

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

    // Generic CRUD operations
    async getAll(resource, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/${resource}${queryString ? '?' + queryString : ''}`;
        return this.request(endpoint);
    }

    async getById(resource, id) {
        return this.request(`/${resource}/${id}`);
    }

    async create(resource, data) {
        return this.request(`/${resource}`, {
            method: 'POST',
            body: data
        });
    }

    async update(resource, id, data) {
        return this.request(`/${resource}/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    async delete(resource, id) {
        return this.request(`/${resource}/${id}`, {
            method: 'DELETE'
        });
    }

    // Specific endpoints
    async getSalesOrders(params = {}) {
        return this.getAll('sales-orders', params);
    }

    async createSalesOrder(data) {
        return this.create('sales-orders', data);
    }

    async getProducts(params = {}) {
        return this.getAll('products', params);
    }

    async createProduct(data) {
        return this.create('products', data);
    }

    async updateProduct(id, data) {
        return this.update('products', id, data);
    }

    async deleteProduct(id) {
        return this.delete('products', id);
    }

    async getInventory(params = {}) {
        return this.getAll('inventory', params);
    }

    async createInventory(data) {
        return this.create('inventory', data);
    }

    async updateInventory(id, data) {
        return this.update('inventory', id, data);
    }

    async deleteInventory(id) {
        return this.delete('inventory', id);
    }

    async getPurchaseOrders(params = {}) {
        return this.getAll('purchase-orders', params);
    }

    async getPurchaseOrder(id) {
        return this.getById('purchase-orders', id);
    }

    async createPurchaseOrder(data) {
        return this.create('purchase-orders', data);
    }

    async updatePurchaseOrder(id, data) {
        return this.update('purchase-orders', id, data);
    }

    async deletePurchaseOrder(id) {
        return this.delete('purchase-orders', id);
    }

    async receivePurchaseOrder(id, branchId) {
        return this.request(`/purchase-orders/${id}/receive`, {
            method: 'POST',
            body: { BranchID: branchId }
        });
    }

    async getSuppliers() {
        return this.getAll('suppliers');
    }

    async getSupplier(id) {
        return this.getById('suppliers', id);
    }

    async createSupplier(data) {
        return this.create('suppliers', data);
    }

    async updateSupplier(id, data) {
        return this.update('suppliers', id, data);
    }

    async deleteSupplier(id) {
        return this.delete('suppliers', id);
    }

    async getCustomers() {
        return this.getAll('customers');
    }

    async createCustomer(data) {
        return this.create('customers', data);
    }

    async updateCustomer(id, data) {
        return this.update('customers', id, data);
    }

    async deleteCustomer(id) {
        return this.delete('customers', id);
    }

    async getEmployees(params = {}) {
        return this.getAll('employees', params);
    }

    async getEmployee(id) {
        return this.getById('employees', id);
    }

    async createEmployee(data) {
        return this.create('employees', data);
    }

    async updateEmployee(id, data) {
        return this.update('employees', id, data);
    }

    async deleteEmployee(id) {
        return this.delete('employees', id);
    }

    async getBranches() {
        return this.getAll('branches');
    }

    async createBranch(data) {
        return this.create('branches', data);
    }

    async updateBranch(id, data) {
        return this.update('branches', id, data);
    }

    async deleteBranch(id) {
        return this.delete('branches', id);
    }

    async getSalesItems(params = {}) {
        return this.getAll('sales-items', params);
    }

    async createSalesItem(data) {
        return this.create('sales-items', data);
    }

    async updateSalesItem(id, data) {
        return this.update('sales-items', id, data);
    }

    async deleteSalesItem(id) {
        return this.delete('sales-items', id);
    }

    async getCategories() {
        return this.getAll('categories');
    }

    async createCategory(data) {
        return this.create('categories', data);
    }

    async updateCategory(id, data) {
        return this.update('categories', id, data);
    }

    async deleteCategory(id) {
        return this.delete('categories', id);
    }

    async getGroups(params = {}) {
        return this.getAll('groups', params);
    }

    async createGroup(data) {
        return this.create('groups', data);
    }

    async updateGroup(id, data) {
        return this.update('groups', id, data);
    }

    async deleteGroup(id) {
        return this.delete('groups', id);
    }

    // Reports
    async getReport(reportType, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/reports/${reportType}${queryString ? '?' + queryString : ''}`);
    }

    async getSalesSummary(params = {}) {
        return this.getReport('sales-summary', params);
    }

    async getFinancialSummary(params = {}) {
        return this.getReport('financial-summary', params);
    }

    async getLowStock(params = {}) {
        return this.getReport('inventory-low-stock', params);
    }

    async getTopProducts(params = {}) {
        return this.getReport('top-products', params);
    }

    // Layout Pages
    async getLayoutPages(params = {}) {
        return this.getAll('layout-pages', params);
    }

    async getLayoutPage(id) {
        return this.getById('layout-pages', id);
    }

    async createLayoutPage(data) {
        return this.create('layout-pages', data);
    }

    async updateLayoutPage(id, data) {
        return this.update('layout-pages', id, data);
    }

    async deleteLayoutPage(id) {
        return this.delete('layout-pages', id);
    }

    // Layout Buttons
    async getLayoutButtons(params = {}) {
        return this.getAll('layout-buttons', params);
    }

    async getLayoutButton(id) {
        return this.getById('layout-buttons', id);
    }

    async createLayoutButton(data) {
        return this.create('layout-buttons', data);
    }

    async updateLayoutButton(id, data) {
        return this.update('layout-buttons', id, data);
    }

    async deleteLayoutButton(id) {
        return this.delete('layout-buttons', id);
    }

    // Payments
    async getPayments(params = {}) {
        return this.getAll('payments', params);
    }

    async getPayment(id) {
        return this.getById('payments', id);
    }

    async createPayment(data) {
        return this.create('payments', data);
    }

    async updatePayment(id, data) {
        return this.update('payments', id, data);
    }

    async deletePayment(id) {
        return this.delete('payments', id);
    }
}

const api = new POSAPI();

