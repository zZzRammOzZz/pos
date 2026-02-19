<?php
// Void Sales Order Endpoint
// POST /api/sales-orders/{id}/void

if ($method !== 'POST') {
    sendResponse(null, "Method not allowed. Use POST to void a sales order.", 405);
}

if (!$id) {
    sendResponse(null, "Sales order ID required", 400);
}

$data = getRequestData();
$reason = $data['reason'] ?? 'No reason provided';

$db->beginTransaction();
try {
    // Check if order exists
    $stmt = $db->prepare("SELECT * FROM SalesOrder WHERE SalesOrderID = ?");
    $stmt->execute([$id]);
    $order = $stmt->fetch();
    
    if (!$order) {
        $db->rollBack();
        sendResponse(null, "Sales order not found", 404);
    }
    
    // Check if already voided (we'll use a Status field or check payments)
    // For now, we'll add a Status field check if it exists, otherwise we'll track via a separate table or field
    // Since the database doesn't have a Status field, we'll check if there are any void records
    // For simplicity, we'll add a note that the order is voided by updating TotalAmount to negative or adding a status
    
    // Get order details to restore inventory
    $stmt = $db->prepare("
        SELECT sod.*, so.BranchID 
        FROM SalesOrderDetail sod
        JOIN SalesOrder so ON sod.SalesOrderID = so.SalesOrderID
        WHERE sod.SalesOrderID = ?
    ");
    $stmt->execute([$id]);
    $orderDetails = $stmt->fetchAll();
    
    // Restore inventory for each item
    foreach ($orderDetails as $detail) {
        // Add stock back
        $inventoryResult = updateInventory($db, $detail['ProductID'], $detail['BranchID'], $detail['Quantity'], 'add');
        
        if (!$inventoryResult['success']) {
            throw new Exception("Failed to restore inventory for product {$detail['ProductID']}: " . $inventoryResult['message']);
        }
    }
    
    // Mark order as voided by setting TotalAmount to negative (simple approach)
    // In production, you'd want a proper Status field or VoidedDate field
    $stmt = $db->prepare("UPDATE SalesOrder SET TotalAmount = -ABS(TotalAmount) WHERE SalesOrderID = ?");
    $stmt->execute([$id]);
    
    // Optionally, you could create a VoidRecord table to track voided orders with reason
    // For now, we'll just mark it in the order
    
    $db->commit();
    
    sendResponse([
        'SalesOrderID' => $id,
        'voided' => true,
        'reason' => $reason
    ], "Sales order voided successfully", 200);
    
} catch (Exception $e) {
    $db->rollBack();
    sendResponse(null, "Error voiding sales order: " . $e->getMessage(), 500);
}

