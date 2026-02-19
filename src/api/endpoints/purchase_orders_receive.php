<?php
// Receive purchase order - updates inventory when items are received
if (!$id) {
    sendResponse(null, "Purchase order ID required", 400);
}

$data = getRequestData();
$branchId = $data['BranchID'] ?? null;

if (!$branchId) {
    sendResponse(null, "BranchID is required to receive items", 400);
}

$db->beginTransaction();
try {
    // Get purchase order details
    $stmt = $db->prepare("
        SELECT pod.ProductID, pod.Quantity, pod.UnitPrice
        FROM PurchaseOrderDetail pod
        WHERE pod.PurchaseOrderID = ?
    ");
    $stmt->execute([$id]);
    $items = $stmt->fetchAll();
    
    if (empty($items)) {
        $db->rollBack();
        sendResponse(null, "Purchase order not found or has no items", 404);
    }
    
    // Update inventory for each item
    $receivedItems = [];
    $errors = [];
    
    foreach ($items as $item) {
        $result = updateInventory($db, $item['ProductID'], $branchId, $item['Quantity'], 'add');
        
        if ($result['success']) {
            $receivedItems[] = [
                'ProductID' => $item['ProductID'],
                'Quantity' => $item['Quantity'],
                'NewStockLevel' => $result['new_quantity']
            ];
        } else {
            $errors[] = [
                'ProductID' => $item['ProductID'],
                'Error' => $result['message']
            ];
        }
    }
    
    if (!empty($errors)) {
        $db->rollBack();
        sendResponse([
            'errors' => $errors,
            'received_items' => $receivedItems
        ], "Some items could not be received", 400);
    }
    
    $db->commit();
    sendResponse([
        'PurchaseOrderID' => $id,
        'BranchID' => $branchId,
        'ItemsReceived' => count($receivedItems),
        'ReceivedItems' => $receivedItems
    ], "Purchase order received successfully. Inventory updated.", 200);
    
} catch (Exception $e) {
    $db->rollBack();
    sendResponse(null, "Error receiving purchase order", 500, $e->getMessage());
}

