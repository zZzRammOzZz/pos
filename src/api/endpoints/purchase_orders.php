<?php
$table = "PurchaseOrder";
$detailTable = "PurchaseOrderDetail";

switch ($method) {
    case 'GET':
        if ($id) {
            // Get purchase order with details and product information
            $stmt = $db->prepare("
                SELECT po.*, s.SupplierName 
                FROM $table po
                LEFT JOIN Supplier s ON po.SupplierID = s.SupplierID
                WHERE po.PurchaseOrderID = ?
            ");
            $stmt->execute([$id]);
            $order = $stmt->fetch();
            
            if ($order) {
                $stmt = $db->prepare("
                    SELECT pod.*, p.SKU, p.Variant, si.ItemName
                    FROM $detailTable pod
                    LEFT JOIN Product p ON pod.ProductID = p.ProductID
                    LEFT JOIN SalesItem si ON p.SalesItemID = si.SalesItemID
                    WHERE pod.PurchaseOrderID = ?
                ");
                $stmt->execute([$id]);
                $order['items'] = $stmt->fetchAll();
                sendResponse($order, "Purchase order retrieved successfully");
            } else {
                sendResponse(null, "Purchase order not found", 404);
            }
        } else {
            $supplierId = $_GET['supplier_id'] ?? null;
            $query = "
                SELECT po.*, s.SupplierName,
                       (SELECT COUNT(*) FROM $detailTable WHERE PurchaseOrderID = po.PurchaseOrderID) as item_count
                FROM $table po
                LEFT JOIN Supplier s ON po.SupplierID = s.SupplierID
            ";
            $params = [];
            
            if ($supplierId) {
                $query .= " WHERE po.SupplierID = ?";
                $params[] = $supplierId;
            }
            
            $query .= " ORDER BY po.OrderDate DESC";
            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();
            sendResponse($results, "Purchase orders retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['SupplierID', 'details']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        if (!is_array($data['details']) || empty($data['details'])) {
            sendResponse(null, "Purchase order must contain at least one item", 400);
        }
        
        $id = generateUUID();
        $db->beginTransaction();
        try {
            // Validate all products exist
            $invalidProducts = [];
            $totalAmount = 0;
            
            foreach ($data['details'] as $detail) {
                if (!isset($detail['ProductID']) || !isset($detail['Quantity']) || !isset($detail['UnitPrice'])) {
                    $db->rollBack();
                    sendResponse(null, "Each item must have ProductID, Quantity, and UnitPrice", 400);
                }
                
                if (!validateProductExists($db, $detail['ProductID'])) {
                    $invalidProducts[] = $detail['ProductID'];
                }
                
                $totalAmount += ($detail['Quantity'] * $detail['UnitPrice']);
            }
            
            if (!empty($invalidProducts)) {
                $db->rollBack();
                sendResponse(null, "Invalid product IDs: " . implode(', ', $invalidProducts), 400);
            }
            
            // Create purchase order
            $stmt = $db->prepare("INSERT INTO $table (PurchaseOrderID, SupplierID, OrderDate, TotalAmount) VALUES (?, ?, ?, ?)");
            $stmt->execute([
                $id,
                $data['SupplierID'],
                $data['OrderDate'] ?? date('Y-m-d'),
                $totalAmount
            ]);
            
            // Insert order details
            $items = [];
            foreach ($data['details'] as $detail) {
                $detailId = generateUUID();
                $stmt = $db->prepare("INSERT INTO $detailTable (PurchaseOrderDetailID, PurchaseOrderID, ProductID, Quantity, UnitPrice) VALUES (?, ?, ?, ?, ?)");
                $stmt->execute([
                    $detailId,
                    $id,
                    $detail['ProductID'],
                    $detail['Quantity'],
                    $detail['UnitPrice']
                ]);
                $items[] = [
                    'ProductID' => $detail['ProductID'],
                    'Quantity' => $detail['Quantity'],
                    'UnitPrice' => $detail['UnitPrice'],
                    'Subtotal' => $detail['Quantity'] * $detail['UnitPrice']
                ];
            }
            
            $db->commit();
            sendResponse([
                'PurchaseOrderID' => $id,
                'TotalAmount' => $totalAmount,
                'ItemCount' => count($items),
                'Items' => $items,
                'Status' => 'Pending'
            ], "Purchase order created successfully", 201);
        } catch (Exception $e) {
            $db->rollBack();
            sendResponse(null, "Error creating purchase order", 500, $e->getMessage());
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Purchase order ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET SupplierID = ?, OrderDate = ?, TotalAmount = ? WHERE PurchaseOrderID = ?");
        if ($stmt->execute([
            $data['SupplierID'] ?? null,
            $data['OrderDate'] ?? null,
            $data['TotalAmount'] ?? null,
            $id
        ])) {
            sendResponse(null, "Purchase order updated successfully");
        } else {
            sendResponse(null, "Purchase order not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Purchase order ID required", 400);
        }
        $db->beginTransaction();
        try {
            $stmt = $db->prepare("DELETE FROM $detailTable WHERE PurchaseOrderID = ?");
            $stmt->execute([$id]);
            $stmt = $db->prepare("DELETE FROM $table WHERE PurchaseOrderID = ?");
            $stmt->execute([$id]);
            $db->commit();
            sendResponse(null, "Purchase order deleted successfully");
        } catch (Exception $e) {
            $db->rollBack();
            sendResponse(null, "Error deleting purchase order", 500, $e->getMessage());
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}
