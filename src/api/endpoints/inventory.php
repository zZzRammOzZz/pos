<?php
$table = "Inventory";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("
                SELECT i.*, 
                       p.SKU, p.Variant, p.UnitPrice,
                       si.ItemName,
                       b.BranchName
                FROM $table i
                LEFT JOIN Product p ON i.ProductID = p.ProductID
                LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                LEFT JOIN Branch b ON i.BranchID = b.BranchID
                WHERE i.InventoryID = ?
            ");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Inventory record retrieved successfully");
            } else {
                sendResponse(null, "Inventory record not found", 404);
            }
        } else {
            $productId = $_GET['product_id'] ?? null;
            $branchId = $_GET['branch_id'] ?? null;
            $lowStock = $_GET['low_stock'] ?? null;
            
            $query = "
                SELECT i.*, 
                       p.SKU, p.Variant, p.UnitPrice,
                       si.ItemName,
                       b.BranchName,
                       CASE 
                           WHEN i.Quantity = 0 THEN 'Out of Stock'
                           WHEN i.Quantity < 10 THEN 'Low Stock'
                           ELSE 'In Stock'
                       END as StockStatus
                FROM $table i
                LEFT JOIN Product p ON i.ProductID = p.ProductID
                LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                LEFT JOIN Branch b ON i.BranchID = b.BranchID
                WHERE 1=1
            ";
            $params = [];
            
            if ($productId && $branchId) {
                $query .= " AND i.ProductID = ? AND i.BranchID = ?";
                $params[] = $productId;
                $params[] = $branchId;
            } elseif ($productId) {
                $query .= " AND i.ProductID = ?";
                $params[] = $productId;
            } elseif ($branchId) {
                $query .= " AND i.BranchID = ?";
                $params[] = $branchId;
            }
            
            if ($lowStock === 'true' || $lowStock === '1') {
                $query .= " AND i.Quantity < 10";
            }
            
            $query .= " ORDER BY i.Quantity ASC, si.ItemName ASC";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();
            
            $summary = [
                'total_items' => count($results),
                'in_stock' => count(array_filter($results, fn($r) => $r['Quantity'] > 0)),
                'low_stock' => count(array_filter($results, fn($r) => $r['Quantity'] > 0 && $r['Quantity'] < 10)),
                'out_of_stock' => count(array_filter($results, fn($r) => $r['Quantity'] == 0))
            ];
            
            sendResponse([
                'summary' => $summary,
                'inventory' => $results
            ], "Inventory records retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['ProductID', 'BranchID']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        // Check if record already exists
        $stmt = $db->prepare("SELECT InventoryID FROM $table WHERE ProductID = ? AND BranchID = ?");
        $stmt->execute([$data['ProductID'], $data['BranchID']]);
        if ($stmt->fetch()) {
            sendResponse(null, "Inventory record already exists for this product and branch. Use PUT to update.", 400);
        }
        
        $id = generateUUID();
        $quantity = $data['Quantity'] ?? 0;
        $stmt = $db->prepare("INSERT INTO $table (InventoryID, ProductID, BranchID, Quantity) VALUES (?, ?, ?, ?)");
        if ($stmt->execute([$id, $data['ProductID'], $data['BranchID'], $quantity])) {
            sendResponse(['InventoryID' => $id, 'Quantity' => $quantity], "Inventory record created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Inventory ID required", 400);
        }
        $data = getRequestData();
        
        // Allow direct quantity update or adjustment
        if (isset($data['Quantity'])) {
            $stmt = $db->prepare("UPDATE $table SET Quantity = ? WHERE InventoryID = ?");
            if ($stmt->execute([$data['Quantity'], $id])) {
                $stmt = $db->prepare("SELECT Quantity FROM $table WHERE InventoryID = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch();
                sendResponse(['InventoryID' => $id, 'NewQuantity' => $result['Quantity']], "Inventory quantity updated successfully");
            } else {
                sendResponse(null, "Inventory record not found", 404);
            }
        } elseif (isset($data['Adjustment'])) {
            // Allow quantity adjustments (positive or negative)
            $stmt = $db->prepare("UPDATE $table SET Quantity = Quantity + ? WHERE InventoryID = ?");
            $adjustment = (int)$data['Adjustment'];
            if ($stmt->execute([$adjustment, $id])) {
                $stmt = $db->prepare("SELECT Quantity FROM $table WHERE InventoryID = ?");
                $stmt->execute([$id]);
                $result = $stmt->fetch();
                if ($result) {
                    sendResponse([
                        'InventoryID' => $id,
                        'Adjustment' => $adjustment,
                        'NewQuantity' => $result['Quantity']
                    ], "Inventory adjusted successfully");
                } else {
                    sendResponse(null, "Inventory record not found", 404);
                }
            } else {
                sendResponse(null, "Inventory record not found", 404);
            }
        } else {
            sendResponse(null, "Either Quantity or Adjustment must be provided", 400);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Inventory ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE InventoryID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Inventory record deleted successfully");
        } else {
            sendResponse(null, "Inventory record not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}
