<?php
$table = "Product";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("
                SELECT p.*, 
                       si.ItemName, si.Description,
                       ig.GroupName,
                       ic.CategoryName
                FROM $table p
                LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                LEFT JOIN ItemGroup ig ON si.GroupID = ig.GroupID
                LEFT JOIN ItemCategory ic ON ig.CategoryID = ic.CategoryID
                WHERE p.ProductID = ?
            ");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                // Get inventory across all branches
                $stmt = $db->prepare("
                    SELECT i.BranchID, i.Quantity, b.BranchName
                    FROM Inventory i
                    LEFT JOIN Branch b ON i.BranchID = b.BranchID
                    WHERE i.ProductID = ?
                    ORDER BY b.BranchName
                ");
                $stmt->execute([$id]);
                $result['inventory'] = $stmt->fetchAll();
                sendResponse($result, "Product retrieved successfully");
            } else {
                sendResponse(null, "Product not found", 404);
            }
        } else {
            $salesItemId = $_GET['sales_item_id'] ?? null;
            $branchId = $_GET['branch_id'] ?? null;
            
            if ($salesItemId) {
                $stmt = $db->prepare("
                    SELECT p.*, 
                           si.ItemName,
                           COALESCE(inv_totals.TotalQuantity, 0) as StockQuantity,
                           CASE 
                               WHEN COALESCE(inv_totals.TotalQuantity, 0) = 0 THEN 'Out of Stock'
                               WHEN COALESCE(inv_totals.TotalQuantity, 0) < 10 THEN 'Low Stock'
                               ELSE 'In Stock'
                           END as StockStatus
                    FROM $table p
                    LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                    LEFT JOIN (
                        SELECT ProductID, SUM(Quantity) as TotalQuantity
                        FROM Inventory
                        GROUP BY ProductID
                    ) inv_totals ON p.ProductID = inv_totals.ProductID
                    WHERE p.SalesItemID = ?
                    ORDER BY p.Variant
                ");
                $stmt->execute([$salesItemId]);
            } elseif ($branchId) {
                // Get products with inventory for a specific branch
                $stmt = $db->prepare("
                    SELECT p.*, 
                           si.ItemName,
                           COALESCE(i.Quantity, 0) as StockQuantity,
                           CASE 
                               WHEN COALESCE(i.Quantity, 0) = 0 THEN 'Out of Stock'
                               WHEN COALESCE(i.Quantity, 0) < 10 THEN 'Low Stock'
                               ELSE 'In Stock'
                           END as StockStatus
                    FROM $table p
                    LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                    LEFT JOIN Inventory i ON p.ProductID = i.ProductID AND i.BranchID = ?
                    ORDER BY si.ItemName, p.Variant
                ");
                $stmt->execute([$branchId]);
            } else {
                // Get products with total inventory across all branches
                $stmt = $db->query("
                    SELECT p.*, 
                           si.ItemName,
                           COALESCE(inv_totals.TotalQuantity, 0) as StockQuantity,
                           CASE 
                               WHEN COALESCE(inv_totals.TotalQuantity, 0) = 0 THEN 'Out of Stock'
                               WHEN COALESCE(inv_totals.TotalQuantity, 0) < 10 THEN 'Low Stock'
                               ELSE 'In Stock'
                           END as StockStatus
                    FROM $table p
                    LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                    LEFT JOIN (
                        SELECT ProductID, SUM(Quantity) as TotalQuantity
                        FROM Inventory
                        GROUP BY ProductID
                    ) inv_totals ON p.ProductID = inv_totals.ProductID
                    ORDER BY si.ItemName, p.SKU
                ");
            }
            $results = $stmt->fetchAll();
            sendResponse($results, "Products retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['SalesItemID']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (ProductID, SalesItemID, SKU, Variant, UnitPrice, Cost) VALUES (?, ?, ?, ?, ?, ?)");
        if ($stmt->execute([
            $id,
            $data['SalesItemID'],
            $data['SKU'] ?? null,
            $data['Variant'] ?? null,
            $data['UnitPrice'] ?? null,
            $data['Cost'] ?? null
        ])) {
            sendResponse(['ProductID' => $id], "Product created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Product ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET SalesItemID = ?, SKU = ?, Variant = ?, UnitPrice = ?, Cost = ? WHERE ProductID = ?");
        if ($stmt->execute([
            $data['SalesItemID'] ?? null,
            $data['SKU'] ?? null,
            $data['Variant'] ?? null,
            $data['UnitPrice'] ?? null,
            $data['Cost'] ?? null,
            $id
        ])) {
            sendResponse(null, "Product updated successfully");
        } else {
            sendResponse(null, "Product not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Product ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE ProductID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Product deleted successfully");
        } else {
            sendResponse(null, "Product not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

