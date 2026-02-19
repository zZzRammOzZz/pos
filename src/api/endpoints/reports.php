<?php
// Reports endpoint - handles various report types
// $id contains the report type when accessed as /api/reports/{type}
$reportType = $id ?? $_GET['type'] ?? null;

if (!$reportType) {
    sendResponse([
        'available_reports' => [
            'sales-summary',
            'sales-by-date',
            'sales-by-branch',
            'sales-by-employee',
            'sales-by-product',
            'inventory-summary',
            'inventory-low-stock',
            'inventory-by-branch',
            'purchase-summary',
            'purchase-by-supplier',
            'financial-summary',
            'top-products',
            'top-customers'
        ],
        'usage' => 'GET /api/reports/{report_type}?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&branch_id=xxx&...'
    ], "Available report types", 200);
}

// Get common filter parameters
$startDate = $_GET['start_date'] ?? date('Y-m-01'); // First day of current month
$endDate = $_GET['end_date'] ?? date('Y-m-d');
$branchId = $_GET['branch_id'] ?? null;
$employeeId = $_GET['employee_id'] ?? null;
$supplierId = $_GET['supplier_id'] ?? null;

try {
    switch ($reportType) {
        case 'sales-summary':
            // Overall sales summary
            $query = "
                SELECT 
                    COUNT(DISTINCT so.SalesOrderID) as total_orders,
                    COUNT(DISTINCT so.CustomerID) as total_customers,
                    SUM(so.TotalAmount) as total_revenue,
                    AVG(so.TotalAmount) as average_order_value,
                    SUM(sod.Quantity) as total_items_sold,
                    MIN(so.OrderDate) as first_order_date,
                    MAX(so.OrderDate) as last_order_date
                FROM SalesOrder so
                LEFT JOIN SalesOrderDetail sod ON so.SalesOrderID = sod.SalesOrderID
                WHERE DATE(so.OrderDate) BETWEEN ? AND ?
            ";
            $params = [$startDate, $endDate];
            
            if ($branchId) {
                $query .= " AND so.BranchID = ?";
                $params[] = $branchId;
            }
            
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $summary = $stmt->fetch();
            
            // Get sales by day
            $query = "
                SELECT 
                    DATE(so.OrderDate) as sale_date,
                    COUNT(*) as order_count,
                    SUM(so.TotalAmount) as daily_revenue,
                    SUM(sod.Quantity) as items_sold
                FROM SalesOrder so
                LEFT JOIN SalesOrderDetail sod ON so.SalesOrderID = sod.SalesOrderID
                WHERE DATE(so.OrderDate) BETWEEN ? AND ?
            ";
            $params = [$startDate, $endDate];
            
            if ($branchId) {
                $query .= " AND so.BranchID = ?";
                $params[] = $branchId;
            }
            
            $query .= " GROUP BY DATE(so.OrderDate) ORDER BY sale_date DESC";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $dailySales = $stmt->fetchAll();
            
            sendResponse([
                'period' => ['start_date' => $startDate, 'end_date' => $endDate],
                'summary' => $summary,
                'daily_breakdown' => $dailySales
            ], "Sales summary report generated successfully");
            break;

        case 'sales-by-branch':
            $query = "
                SELECT 
                    b.BranchID,
                    b.BranchName,
                    b.City,
                    COUNT(DISTINCT so.SalesOrderID) as order_count,
                    COUNT(DISTINCT so.CustomerID) as customer_count,
                    SUM(so.TotalAmount) as total_revenue,
                    AVG(so.TotalAmount) as average_order_value,
                    SUM(sod.Quantity) as items_sold
                FROM Branch b
                LEFT JOIN SalesOrder so ON b.BranchID = so.BranchID 
                    AND DATE(so.OrderDate) BETWEEN ? AND ?
                LEFT JOIN SalesOrderDetail sod ON so.SalesOrderID = sod.SalesOrderID
                WHERE 1=1
            ";
            $params = [$startDate, $endDate];
            
            if ($branchId) {
                $query .= " AND b.BranchID = ?";
                $params[] = $branchId;
            }
            
            $query .= " GROUP BY b.BranchID, b.BranchName, b.City ORDER BY total_revenue DESC";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();
            
            sendResponse([
                'period' => ['start_date' => $startDate, 'end_date' => $endDate],
                'branches' => $results
            ], "Sales by branch report generated successfully");
            break;

        case 'sales-by-employee':
            $query = "
                SELECT 
                    e.EmployeeID,
                    e.FirstName,
                    e.LastName,
                    e.Position,
                    b.BranchName,
                    COUNT(DISTINCT so.SalesOrderID) as order_count,
                    SUM(so.TotalAmount) as total_revenue,
                    AVG(so.TotalAmount) as average_order_value,
                    SUM(sod.Quantity) as items_sold
                FROM Employee e
                LEFT JOIN SalesOrder so ON e.EmployeeID = so.EmployeeID 
                    AND DATE(so.OrderDate) BETWEEN ? AND ?
                LEFT JOIN SalesOrderDetail sod ON so.SalesOrderID = sod.SalesOrderID
                LEFT JOIN Branch b ON e.BranchID = b.BranchID
                WHERE 1=1
            ";
            $params = [$startDate, $endDate];
            
            if ($employeeId) {
                $query .= " AND e.EmployeeID = ?";
                $params[] = $employeeId;
            }
            if ($branchId) {
                $query .= " AND e.BranchID = ?";
                $params[] = $branchId;
            }
            
            $query .= " GROUP BY e.EmployeeID, e.FirstName, e.LastName, e.Position, b.BranchName 
                       HAVING order_count > 0
                       ORDER BY total_revenue DESC";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();
            
            sendResponse([
                'period' => ['start_date' => $startDate, 'end_date' => $endDate],
                'employees' => $results
            ], "Sales by employee report generated successfully");
            break;

        case 'sales-by-product':
            $query = "
                SELECT 
                    p.ProductID,
                    p.SKU,
                    p.Variant,
                    si.ItemName,
                    SUM(sod.Quantity) as total_quantity_sold,
                    SUM(sod.Quantity * sod.UnitPrice) as total_revenue,
                    AVG(sod.UnitPrice) as average_price,
                    COUNT(DISTINCT so.SalesOrderID) as times_ordered,
                    COUNT(DISTINCT so.BranchID) as branches_sold_at
                FROM Product p
                LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                LEFT JOIN SalesOrderDetail sod ON p.ProductID = sod.ProductID
                LEFT JOIN SalesOrder so ON sod.SalesOrderID = so.SalesOrderID
                    AND DATE(so.OrderDate) BETWEEN ? AND ?
                WHERE 1=1
            ";
            $params = [$startDate, $endDate];
            
            if ($branchId) {
                $query .= " AND so.BranchID = ?";
                $params[] = $branchId;
            }
            
            $query .= " GROUP BY p.ProductID, p.SKU, p.Variant, si.ItemName 
                       HAVING total_quantity_sold > 0
                       ORDER BY total_revenue DESC
                       LIMIT 100";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();
            
            sendResponse([
                'period' => ['start_date' => $startDate, 'end_date' => $endDate],
                'products' => $results
            ], "Sales by product report generated successfully");
            break;

        case 'inventory-summary':
            $query = "
                SELECT 
                    COUNT(DISTINCT i.ProductID) as total_products,
                    COUNT(DISTINCT i.BranchID) as total_branches,
                    SUM(i.Quantity) as total_quantity,
                    SUM(i.Quantity * p.UnitPrice) as total_inventory_value,
                    SUM(CASE WHEN i.Quantity = 0 THEN 1 ELSE 0 END) as out_of_stock_count,
                    SUM(CASE WHEN i.Quantity > 0 AND i.Quantity < 10 THEN 1 ELSE 0 END) as low_stock_count,
                    AVG(i.Quantity) as average_stock_level
                FROM Inventory i
                LEFT JOIN Product p ON i.ProductID = p.ProductID
                WHERE 1=1
            ";
            $params = [];
            
            if ($branchId) {
                $query .= " AND i.BranchID = ?";
                $params[] = $branchId;
            }
            
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $summary = $stmt->fetch();
            
            // Get inventory by branch
            $query = "
                SELECT 
                    b.BranchID,
                    b.BranchName,
                    COUNT(DISTINCT i.ProductID) as product_count,
                    SUM(i.Quantity) as total_quantity,
                    SUM(i.Quantity * p.UnitPrice) as inventory_value,
                    SUM(CASE WHEN i.Quantity = 0 THEN 1 ELSE 0 END) as out_of_stock,
                    SUM(CASE WHEN i.Quantity > 0 AND i.Quantity < 10 THEN 1 ELSE 0 END) as low_stock
                FROM Branch b
                LEFT JOIN Inventory i ON b.BranchID = i.BranchID
                LEFT JOIN Product p ON i.ProductID = p.ProductID
                WHERE 1=1
            ";
            $params = [];
            
            if ($branchId) {
                $query .= " AND b.BranchID = ?";
                $params[] = $branchId;
            }
            
            $query .= " GROUP BY b.BranchID, b.BranchName ORDER BY inventory_value DESC";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $byBranch = $stmt->fetchAll();
            
            sendResponse([
                'summary' => $summary,
                'by_branch' => $byBranch
            ], "Inventory summary report generated successfully");
            break;

        case 'inventory-low-stock':
            $threshold = $_GET['threshold'] ?? 10;
            $query = "
                SELECT 
                    i.InventoryID,
                    i.ProductID,
                    i.BranchID,
                    i.Quantity,
                    p.SKU,
                    p.Variant,
                    p.UnitPrice,
                    si.ItemName,
                    b.BranchName,
                    CASE 
                        WHEN i.Quantity = 0 THEN 'Out of Stock'
                        WHEN i.Quantity < ? THEN 'Low Stock'
                        ELSE 'Normal'
                    END as stock_status,
                    (i.Quantity * p.UnitPrice) as inventory_value
                FROM Inventory i
                LEFT JOIN Product p ON i.ProductID = p.ProductID
                LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                LEFT JOIN Branch b ON i.BranchID = b.BranchID
                WHERE i.Quantity < ?
            ";
            $params = [$threshold, $threshold];
            
            if ($branchId) {
                $query .= " AND i.BranchID = ?";
                $params[] = $branchId;
            }
            
            $query .= " ORDER BY i.Quantity ASC, si.ItemName ASC";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();
            
            sendResponse([
                'threshold' => $threshold,
                'low_stock_items' => $results,
                'total_items' => count($results)
            ], "Low stock report generated successfully");
            break;

        case 'purchase-summary':
            $query = "
                SELECT 
                    COUNT(DISTINCT po.PurchaseOrderID) as total_orders,
                    COUNT(DISTINCT po.SupplierID) as total_suppliers,
                    SUM(po.TotalAmount) as total_purchases,
                    AVG(po.TotalAmount) as average_order_value,
                    SUM(pod.Quantity) as total_items_purchased,
                    MIN(po.OrderDate) as first_order_date,
                    MAX(po.OrderDate) as last_order_date
                FROM PurchaseOrder po
                LEFT JOIN PurchaseOrderDetail pod ON po.PurchaseOrderID = pod.PurchaseOrderID
                WHERE DATE(po.OrderDate) BETWEEN ? AND ?
            ";
            $params = [$startDate, $endDate];
            
            if ($supplierId) {
                $query .= " AND po.SupplierID = ?";
                $params[] = $supplierId;
            }
            
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $summary = $stmt->fetch();
            
            // Get purchases by supplier
            $query = "
                SELECT 
                    s.SupplierID,
                    s.SupplierName,
                    COUNT(DISTINCT po.PurchaseOrderID) as order_count,
                    SUM(po.TotalAmount) as total_purchases,
                    AVG(po.TotalAmount) as average_order_value,
                    SUM(pod.Quantity) as items_purchased
                FROM Supplier s
                LEFT JOIN PurchaseOrder po ON s.SupplierID = po.SupplierID 
                    AND DATE(po.OrderDate) BETWEEN ? AND ?
                LEFT JOIN PurchaseOrderDetail pod ON po.PurchaseOrderID = pod.PurchaseOrderID
                WHERE 1=1
            ";
            $params = [$startDate, $endDate];
            
            if ($supplierId) {
                $query .= " AND s.SupplierID = ?";
                $params[] = $supplierId;
            }
            
            $query .= " GROUP BY s.SupplierID, s.SupplierName 
                       HAVING order_count > 0
                       ORDER BY total_purchases DESC";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $bySupplier = $stmt->fetchAll();
            
            sendResponse([
                'period' => ['start_date' => $startDate, 'end_date' => $endDate],
                'summary' => $summary,
                'by_supplier' => $bySupplier
            ], "Purchase summary report generated successfully");
            break;

        case 'financial-summary':
            // Sales revenue
            $query = "
                SELECT 
                    SUM(so.TotalAmount) as total_revenue,
                    COUNT(DISTINCT so.SalesOrderID) as sales_count
                FROM SalesOrder so
                WHERE DATE(so.OrderDate) BETWEEN ? AND ?
            ";
            $params = [$startDate, $endDate];
            if ($branchId) {
                $query .= " AND so.BranchID = ?";
                $params[] = $branchId;
            }
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $sales = $stmt->fetch();
            
            // Purchase costs
            $query = "
                SELECT 
                    SUM(po.TotalAmount) as total_purchases
                FROM PurchaseOrder po
                WHERE DATE(po.OrderDate) BETWEEN ? AND ?
            ";
            $params = [$startDate, $endDate];
            if ($supplierId) {
                $query .= " AND po.SupplierID = ?";
                $params[] = $supplierId;
            }
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $purchases = $stmt->fetch();
            
            // Payments received
            $query = "
                SELECT 
                    SUM(p.Amount) as total_payments,
                    COUNT(*) as payment_count
                FROM Payment p
                LEFT JOIN SalesOrder so ON p.SalesOrderID = so.SalesOrderID
                WHERE DATE(p.PaymentDate) BETWEEN ? AND ?
            ";
            $params = [$startDate, $endDate];
            if ($branchId) {
                $query .= " AND so.BranchID = ?";
                $params[] = $branchId;
            }
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $payments = $stmt->fetch();
            
            $revenue = (float)($sales['total_revenue'] ?? 0);
            $costs = (float)($purchases['total_purchases'] ?? 0);
            $profit = $revenue - $costs;
            $profitMargin = $revenue > 0 ? ($profit / $revenue) * 100 : 0;
            
            sendResponse([
                'period' => ['start_date' => $startDate, 'end_date' => $endDate],
                'revenue' => [
                    'total_sales' => $revenue,
                    'sales_count' => (int)($sales['sales_count'] ?? 0),
                    'average_sale' => $sales['sales_count'] > 0 ? $revenue / $sales['sales_count'] : 0
                ],
                'costs' => [
                    'total_purchases' => $costs
                ],
                'profit' => [
                    'gross_profit' => $profit,
                    'profit_margin_percent' => round($profitMargin, 2)
                ],
                'payments' => [
                    'total_received' => (float)($payments['total_payments'] ?? 0),
                    'payment_count' => (int)($payments['payment_count'] ?? 0)
                ]
            ], "Financial summary report generated successfully");
            break;

        case 'top-products':
            $limit = (int)($_GET['limit'] ?? 10);
            $query = "
                SELECT 
                    p.ProductID,
                    p.SKU,
                    p.Variant,
                    si.ItemName,
                    COALESCE(SUM(sod.Quantity), 0) as total_sold,
                    COALESCE(SUM(sod.Quantity * sod.UnitPrice), 0) as total_revenue,
                    COUNT(DISTINCT so.SalesOrderID) as order_count,
                    COALESCE(AVG(sod.UnitPrice), 0) as average_price
                FROM Product p
                LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                LEFT JOIN SalesOrderDetail sod ON p.ProductID = sod.ProductID
                LEFT JOIN SalesOrder so ON sod.SalesOrderID = so.SalesOrderID
                    AND DATE(so.OrderDate) BETWEEN ? AND ?
            ";
            $params = [$startDate, $endDate];
            
            if ($branchId) {
                $query .= " AND so.BranchID = ?";
                $params[] = $branchId;
            }
            
            $query .= " GROUP BY p.ProductID, p.SKU, p.Variant, si.ItemName 
                       HAVING total_sold > 0
                       ORDER BY total_revenue DESC
                       LIMIT " . (int)$limit;
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();
            
            sendResponse([
                'period' => ['start_date' => $startDate, 'end_date' => $endDate],
                'top_products' => $results ?: []
            ], "Top products report generated successfully");
            break;

        case 'top-customers':
            $limit = (int)($_GET['limit'] ?? 10);
            $query = "
                SELECT 
                    c.CustomerID,
                    c.FirstName,
                    c.LastName,
                    c.Phone,
                    COUNT(DISTINCT so.SalesOrderID) as order_count,
                    COALESCE(SUM(so.TotalAmount), 0) as total_spent,
                    COALESCE(AVG(so.TotalAmount), 0) as average_order_value,
                    MAX(so.OrderDate) as last_purchase_date
                FROM Customer c
                LEFT JOIN SalesOrder so ON c.CustomerID = so.CustomerID
                    AND DATE(so.OrderDate) BETWEEN ? AND ?
            ";
            $params = [$startDate, $endDate];
            
            if ($branchId) {
                $query .= " AND so.BranchID = ?";
                $params[] = $branchId;
            }
            
            $query .= " GROUP BY c.CustomerID, c.FirstName, c.LastName, c.Phone 
                       HAVING order_count > 0
                       ORDER BY total_spent DESC
                       LIMIT " . (int)$limit;
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();
            
            sendResponse([
                'period' => ['start_date' => $startDate, 'end_date' => $endDate],
                'top_customers' => $results ?: []
            ], "Top customers report generated successfully");
            break;

        default:
            sendResponse(null, "Report type '$reportType' not found", 404);
    }
} catch (Exception $e) {
    sendResponse(null, "Error generating report", 500, $e->getMessage());
}

