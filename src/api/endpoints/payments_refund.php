<?php
// Refund Payment Endpoint
// POST /api/payments/{id}/refund

if ($method !== 'POST') {
    sendResponse(null, "Method not allowed. Use POST to refund a payment.", 405);
}

if (!$id) {
    sendResponse(null, "Payment ID required", 400);
}

$data = getRequestData();
$refundAmount = $data['amount'] ?? null;
$reason = $data['reason'] ?? 'No reason provided';

if (!$refundAmount || $refundAmount <= 0) {
    sendResponse(null, "Valid refund amount required", 400);
}

$db->beginTransaction();
try {
    // Get payment details
    $stmt = $db->prepare("SELECT * FROM Payment WHERE PaymentID = ?");
    $stmt->execute([$id]);
    $payment = $stmt->fetch();
    
    if (!$payment) {
        $db->rollBack();
        sendResponse(null, "Payment not found", 404);
    }
    
    // Validate refund amount doesn't exceed payment amount
    $originalAmount = (float)$payment['Amount'];
    $refundAmount = (float)$refundAmount;
    
    if ($refundAmount > $originalAmount) {
        $db->rollBack();
        sendResponse(null, "Refund amount cannot exceed original payment amount", 400);
    }
    
    // Get sales order to restore inventory if full refund
    if ($refundAmount >= $originalAmount) {
        $orderId = $payment['SalesOrderID'];
        
        // Get order details to restore inventory
        $stmt = $db->prepare("
            SELECT sod.*, so.BranchID 
            FROM SalesOrderDetail sod
            JOIN SalesOrder so ON sod.SalesOrderID = so.SalesOrderID
            WHERE sod.SalesOrderID = ?
        ");
        $stmt->execute([$orderId]);
        $orderDetails = $stmt->fetchAll();
        
        // Restore inventory for each item
        foreach ($orderDetails as $detail) {
            // Add stock back
            $inventoryResult = updateInventory($db, $detail['ProductID'], $detail['BranchID'], $detail['Quantity'], 'add');
            
            if (!$inventoryResult['success']) {
                throw new Exception("Failed to restore inventory for product {$detail['ProductID']}: " . $inventoryResult['message']);
            }
        }
        
        // Mark order as voided if full refund
        $stmt = $db->prepare("UPDATE SalesOrder SET TotalAmount = -ABS(TotalAmount) WHERE SalesOrderID = ?");
        $stmt->execute([$orderId]);
    }
    
    // Create refund record (negative payment)
    $refundId = generateUUID();
    $stmt = $db->prepare("INSERT INTO Payment (PaymentID, SalesOrderID, Amount, PaymentMethod, PaymentDate) VALUES (?, ?, ?, ?, ?)");
    $stmt->execute([
        $refundId,
        $payment['SalesOrderID'],
        -$refundAmount, // Negative amount for refund
        $payment['PaymentMethod'] . ' (Refund)',
        date('Y-m-d H:i:s')
    ]);
    
    $db->commit();
    
    sendResponse([
        'RefundID' => $refundId,
        'OriginalPaymentID' => $id,
        'RefundAmount' => $refundAmount,
        'Reason' => $reason
    ], "Refund processed successfully", 200);
    
} catch (Exception $e) {
    $db->rollBack();
    sendResponse(null, "Error processing refund: " . $e->getMessage(), 500);
}

