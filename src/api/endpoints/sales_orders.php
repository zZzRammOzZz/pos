<?php
$table = "SalesOrder";
$detailTable = "SalesOrderDetail";

switch ($method) {
    case 'GET':
        if ($id) {
            // Get sales order with details and product information
            $stmt = $db->prepare("
                SELECT so.*, 
                       c.FirstName as CustomerFirstName, c.LastName as CustomerLastName,
                       e.FirstName as EmployeeFirstName, e.LastName as EmployeeLastName,
                       b.BranchName
                FROM $table so
                LEFT JOIN Customer c ON so.CustomerID = c.CustomerID
                LEFT JOIN Employee e ON so.EmployeeID = e.EmployeeID
                LEFT JOIN Branch b ON so.BranchID = b.BranchID
                WHERE so.SalesOrderID = ?
            ");
            $stmt->execute([$id]);
            $order = $stmt->fetch();
            
            if ($order) {
                $stmt = $db->prepare("
                    SELECT sod.*, 
                           p.SKU, p.Variant, si.ItemName,
                           (sod.Quantity * sod.UnitPrice) as LineTotal
                    FROM $detailTable sod
                    LEFT JOIN Product p ON sod.ProductID = p.ProductID
                    LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                    WHERE sod.SalesOrderID = ?
                ");
                $stmt->execute([$id]);
                $order['items'] = $stmt->fetchAll();
                
                // Get payment information
                $stmt = $db->prepare("SELECT * FROM Payment WHERE SalesOrderID = ?");
                $stmt->execute([$id]);
                $order['payments'] = $stmt->fetchAll();
                
                sendResponse($order, "Sales order retrieved successfully");
            } else {
                sendResponse(null, "Sales order not found", 404);
            }
        } else {
            $customerId = $_GET['customer_id'] ?? null;
            $branchId = $_GET['branch_id'] ?? null;
            $employeeId = $_GET['employee_id'] ?? null;
            
            $query = "
                SELECT so.*, 
                       c.FirstName as CustomerFirstName, c.LastName as CustomerLastName,
                       b.BranchName,
                       (SELECT COUNT(*) FROM $detailTable WHERE SalesOrderID = so.SalesOrderID) as item_count
                FROM $table so
                LEFT JOIN Customer c ON so.CustomerID = c.CustomerID
                LEFT JOIN Branch b ON so.BranchID = b.BranchID
                WHERE 1=1
            ";
            $params = [];
            
            if ($customerId) {
                $query .= " AND so.CustomerID = ?";
                $params[] = $customerId;
            }
            if ($branchId) {
                $query .= " AND so.BranchID = ?";
                $params[] = $branchId;
            }
            if ($employeeId) {
                $query .= " AND so.EmployeeID = ?";
                $params[] = $employeeId;
            }
            
            $query .= " ORDER BY so.OrderDate DESC";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();
            sendResponse($results, "Sales orders retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        // CustomerID is optional (can be NULL for walk-in customers)
        $missing = validateRequired($data, ['EmployeeID', 'BranchID', 'details']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        // Ensure CustomerID is set (can be null)
        if (!isset($data['CustomerID'])) {
            $data['CustomerID'] = null;
        }
        
        if (!is_array($data['details']) || empty($data['details'])) {
            sendResponse(null, "Sales order must contain at least one item", 400);
        }
        
        $id = generateUUID();
        $db->beginTransaction();
        try {
            // Validate stock availability and get prices
            $stockIssues = [];
            $items = [];
            $totalAmount = 0;
            
            foreach ($data['details'] as $detail) {
                if (!isset($detail['ProductID']) || !isset($detail['Quantity'])) {
                    $db->rollBack();
                    sendResponse(null, "Each item must have ProductID and Quantity", 400);
                }
                
                $productId = $detail['ProductID'];
                $quantity = (int)$detail['Quantity'];
                
                // Validate product exists
                if (!validateProductExists($db, $productId)) {
                    $stockIssues[] = [
                        'ProductID' => $productId,
                        'Issue' => 'Product not found'
                    ];
                    continue;
                }
                
                // Check stock availability
                $stockCheck = checkStockAvailability($db, $productId, $data['BranchID'], $quantity);
                
                if (!$stockCheck['sufficient']) {
                    $stockIssues[] = [
                        'ProductID' => $productId,
                        'Requested' => $stockCheck['requested'],
                        'Available' => $stockCheck['available'],
                        'Issue' => 'Insufficient stock'
                    ];
                    continue;
                }
                
                // Get product price (use provided price or fetch from database)
                $unitPrice = $detail['UnitPrice'] ?? getProductPrice($db, $productId);
                
                if ($unitPrice === null) {
                    $stockIssues[] = [
                        'ProductID' => $productId,
                        'Issue' => 'Product price not found'
                    ];
                    continue;
                }
                
                $lineTotal = $quantity * $unitPrice;
                $totalAmount += $lineTotal;
                
                $items[] = [
                    'ProductID' => $productId,
                    'Quantity' => $quantity,
                    'UnitPrice' => $unitPrice,
                    'LineTotal' => $lineTotal
                ];
            }
            
            // If there are stock issues, return error
            if (!empty($stockIssues)) {
                $db->rollBack();
                sendResponse([
                    'stock_issues' => $stockIssues,
                    'valid_items' => $items
                ], "Cannot create order due to stock issues", 400);
            }
            
            // Create sales order
            $stmt = $db->prepare("INSERT INTO $table (SalesOrderID, CustomerID, EmployeeID, BranchID, OrderDate, TotalAmount) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $id,
                $data['CustomerID'],
                $data['EmployeeID'],
                $data['BranchID'],
                $data['OrderDate'] ?? date('Y-m-d H:i:s'),
                $totalAmount
            ]);
            
            // Insert order details and update inventory
            $orderItems = [];
            foreach ($items as $item) {
                $detailId = generateUUID();
                $stmt = $db->prepare("INSERT INTO $detailTable (DetailID, SalesOrderID, ProductID, Quantity, UnitPrice) VALUES (?, ?, ?, ?, ?)");
                $stmt->execute([
                    $detailId,
                    $id,
                    $item['ProductID'],
                    $item['Quantity'],
                    $item['UnitPrice']
                ]);
                
                // Update inventory (deduct stock)
                $inventoryResult = updateInventory($db, $item['ProductID'], $data['BranchID'], $item['Quantity'], 'subtract');
                
                if (!$inventoryResult['success']) {
                    throw new Exception("Failed to update inventory for product {$item['ProductID']}: " . $inventoryResult['message']);
                }
                
                $orderItems[] = [
                    'ProductID' => $item['ProductID'],
                    'Quantity' => $item['Quantity'],
                    'UnitPrice' => $item['UnitPrice'],
                    'LineTotal' => $item['LineTotal'],
                    'NewStockLevel' => $inventoryResult['new_quantity']
                ];
            }
            
            $db->commit();
            sendResponse([
                'SalesOrderID' => $id,
                'TotalAmount' => $totalAmount,
                'ItemCount' => count($orderItems),
                'Items' => $orderItems,
                'Status' => 'Completed'
            ], "Sales order created successfully. Stock has been deducted.", 201);
            
        } catch (Exception $e) {
            $db->rollBack();
            sendResponse(null, "Error creating sales order", 500, $e->getMessage());
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Sales order ID required", 400);
        }
        sendResponse(null, "Sales orders cannot be modified after creation. Please create a new order or process a return.", 405);
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Sales order ID required", 400);
        }
        sendResponse(null, "Sales orders cannot be deleted. Please process a return/refund instead.", 405);
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}
