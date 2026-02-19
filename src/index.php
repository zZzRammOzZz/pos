<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>POS System API</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        h1 {
            color: #333;
            border-bottom: 3px solid #4CAF50;
            padding-bottom: 10px;
        }
        .endpoint {
            background: #f9f9f9;
            padding: 15px;
            margin: 10px 0;
            border-left: 4px solid #4CAF50;
            border-radius: 4px;
        }
        .method {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 3px;
            font-weight: bold;
            font-size: 12px;
            margin-right: 10px;
        }
        .get { background: #2196F3; color: white; }
        .post { background: #4CAF50; color: white; }
        .put { background: #FF9800; color: white; }
        .delete { background: #f44336; color: white; }
        code {
            background: #e0e0e0;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
        }
        .example {
            background: #263238;
            color: #aed581;
            padding: 15px;
            border-radius: 4px;
            margin: 10px 0;
            overflow-x: auto;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚀 POS System REST API</h1>
        <p>Welcome to the Point of Sale System API. All endpoints return JSON responses.</p>
        
        <div style="background: #e0f2fe; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #0ea5e9;">
            <h3 style="margin-top: 0; color: #0369a1;">
                <i class="fas fa-tachometer-alt"></i> Admin Dashboard Available!
            </h3>
            <p>Access the full admin dashboard at: <a href="/dashboard/" style="color: #0369a1; font-weight: 600;">/dashboard/</a></p>
            <p style="margin-bottom: 0; font-size: 0.9em; color: #075985;">The dashboard provides a complete interface for managing your POS system.</p>
        </div>
        
        <h2>Base URL</h2>
        <p><code>http://localhost:8000/api</code></p>
        
        <h2>Available Endpoints</h2>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/branches</strong> - Manage branches
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/employees</strong> - Manage employees (filter: ?branch_id=xxx)
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/customers</strong> - Manage customers
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/categories</strong> - Manage item categories
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/groups</strong> - Manage item groups (filter: ?category_id=xxx)
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/sales-items</strong> - Manage sales items (filter: ?group_id=xxx)
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/products</strong> - Manage products (filters: ?sales_item_id=xxx&branch_id=xxx)<br>
            <span style="margin-left: 20px; color: #666;">Includes inventory information and stock status when branch_id is provided</span>
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/suppliers</strong> - Manage suppliers
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/purchase-orders</strong> - Manage purchase orders (filter: ?supplier_id=xxx)<br>
            <span style="margin-left: 20px; color: #666;">POST /api/purchase-orders/{id}/receive</span> - Receive purchase order and update inventory
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/sales-orders</strong> - Manage sales orders (filters: ?customer_id=xxx&branch_id=xxx&employee_id=xxx)<br>
            <span style="margin-left: 20px; color: #666;">Automatically validates stock and deducts inventory on creation</span>
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/inventory</strong> - Manage inventory (filters: ?product_id=xxx&branch_id=xxx&low_stock=true)<br>
            <span style="margin-left: 20px; color: #666;">Includes stock status, low stock alerts, and summary statistics</span>
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/payments</strong> - Manage payments (filter: ?sales_order_id=xxx)
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/layout-pages</strong> - Manage POS layout pages (filter: ?branch_id=xxx)
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <span class="method post">POST</span>
            <span class="method put">PUT</span>
            <span class="method delete">DELETE</span>
            <strong>/api/layout-buttons</strong> - Manage POS layout buttons (filter: ?page_id=xxx)
        </div>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <strong>/api/reports</strong> - View available report types<br>
            <span style="margin-left: 20px; color: #666;">GET /api/reports/{report_type} - Generate specific report</span>
        </div>
        
        <h3>Available Reports</h3>
        <div style="background: #f9f9f9; padding: 15px; border-radius: 4px; margin: 10px 0;">
            <strong>Sales Reports:</strong><br>
            • <code>sales-summary</code> - Overall sales statistics and daily breakdown<br>
            • <code>sales-by-branch</code> - Sales performance by branch<br>
            • <code>sales-by-employee</code> - Sales performance by employee<br>
            • <code>sales-by-product</code> - Product sales analysis<br>
            <br>
            <strong>Inventory Reports:</strong><br>
            • <code>inventory-summary</code> - Overall inventory statistics<br>
            • <code>inventory-low-stock</code> - Items below threshold (default: 10)<br>
            • <code>inventory-by-branch</code> - Inventory breakdown by branch<br>
            <br>
            <strong>Purchase Reports:</strong><br>
            • <code>purchase-summary</code> - Purchase order statistics<br>
            • <code>purchase-by-supplier</code> - Purchases by supplier<br>
            <br>
            <strong>Financial Reports:</strong><br>
            • <code>financial-summary</code> - Revenue, costs, profit analysis<br>
            • <code>top-products</code> - Best selling products (limit: 10)<br>
            • <code>top-customers</code> - Top customers by spending (limit: 10)<br>
            <br>
            <strong>Report Filters:</strong><br>
            • <code>?start_date=YYYY-MM-DD</code> - Start date (default: first of month)<br>
            • <code>?end_date=YYYY-MM-DD</code> - End date (default: today)<br>
            • <code>?branch_id=xxx</code> - Filter by branch<br>
            • <code>?employee_id=xxx</code> - Filter by employee<br>
            • <code>?supplier_id=xxx</code> - Filter by supplier<br>
            • <code>?threshold=10</code> - Low stock threshold<br>
            • <code>?limit=10</code> - Limit for top products/customers
        </div>
        
        <h2>Example Usage</h2>
        <div class="example">
GET /api/branches
POST /api/branches
Body: {"BranchName": "Main Store", "Address": "123 Main St", "City": "New York"}

GET /api/products?branch_id=xxx (shows stock levels)
GET /api/inventory?low_stock=true (shows low stock items)

POST /api/purchase-orders
Body: {
  "SupplierID": "xxx",
  "details": [
    {"ProductID": "xxx", "Quantity": 50, "UnitPrice": 5.00}
  ]
}

POST /api/purchase-orders/{id}/receive
Body: {"BranchID": "xxx"} (updates inventory)

POST /api/sales-orders
Body: {
  "CustomerID": "xxx",
  "EmployeeID": "xxx",
  "BranchID": "xxx",
  "details": [
    {"ProductID": "xxx", "Quantity": 2}
  ]
}
Note: Automatically validates stock, gets prices, and deducts inventory

GET /api/reports/sales-summary?start_date=2024-01-01&end_date=2024-01-31
GET /api/reports/inventory-low-stock?threshold=5&branch_id=xxx
GET /api/reports/financial-summary?start_date=2024-01-01&end_date=2024-01-31
GET /api/reports/top-products?limit=20&branch_id=xxx
        </div>
        
        <h2>Response Format</h2>
        <div class="example">
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
        </div>
        
        <p><strong>Note:</strong> Make sure to import <code>db.sql</code> into your MySQL database first!</p>
    </div>
</body>
</html>

