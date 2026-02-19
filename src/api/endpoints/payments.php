<?php
$table = "Payment";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE PaymentID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Payment retrieved successfully");
            } else {
                sendResponse(null, "Payment not found", 404);
            }
        } else {
            $salesOrderId = $_GET['sales_order_id'] ?? null;
            if ($salesOrderId) {
                $stmt = $db->prepare("SELECT * FROM $table WHERE SalesOrderID = ? ORDER BY PaymentDate DESC");
                $stmt->execute([$salesOrderId]);
            } else {
                $stmt = $db->query("SELECT * FROM $table ORDER BY PaymentDate DESC");
            }
            $results = $stmt->fetchAll();
            sendResponse($results, "Payments retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['SalesOrderID', 'Amount', 'PaymentMethod']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        // Validate SalesOrderID exists
        $checkOrder = $db->prepare("SELECT SalesOrderID FROM SalesOrder WHERE SalesOrderID = ?");
        $checkOrder->execute([$data['SalesOrderID']]);
        if (!$checkOrder->fetch()) {
            sendResponse(null, "Sales Order not found", 404);
        }
        
        $id = generateUUID();
        $paymentDate = $data['PaymentDate'] ?? date('Y-m-d H:i:s');
        
        // Ensure PaymentDate is in correct format
        if (is_string($paymentDate)) {
            $paymentDate = date('Y-m-d H:i:s', strtotime($paymentDate));
        }
        
        $stmt = $db->prepare("INSERT INTO $table (PaymentID, SalesOrderID, Amount, PaymentMethod, PaymentDate) VALUES (?, ?, ?, ?, ?)");
        try {
            if ($stmt->execute([
                $id,
                $data['SalesOrderID'],
                $data['Amount'],
                $data['PaymentMethod'],
                $paymentDate
            ])) {
                sendResponse(['PaymentID' => $id], "Payment created successfully", 201);
            } else {
                $errorInfo = $stmt->errorInfo();
                sendResponse(null, "Failed to create payment: " . ($errorInfo[2] ?? "Database error"), 500);
            }
        } catch (Exception $e) {
            sendResponse(null, "Error creating payment: " . $e->getMessage(), 500);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Payment ID required", 400);
        }
        $data = getRequestData();
        
        // Validate SalesOrderID if provided
        if (isset($data['SalesOrderID']) && $data['SalesOrderID']) {
            $checkOrder = $db->prepare("SELECT SalesOrderID FROM SalesOrder WHERE SalesOrderID = ?");
            $checkOrder->execute([$data['SalesOrderID']]);
            if (!$checkOrder->fetch()) {
                sendResponse(null, "Sales Order not found", 404);
            }
        }
        
        $paymentDate = $data['PaymentDate'] ?? null;
        if ($paymentDate && is_string($paymentDate)) {
            $paymentDate = date('Y-m-d H:i:s', strtotime($paymentDate));
        }
        
        $stmt = $db->prepare("UPDATE $table SET SalesOrderID = ?, Amount = ?, PaymentMethod = ?, PaymentDate = ? WHERE PaymentID = ?");
        try {
            if ($stmt->execute([
                $data['SalesOrderID'] ?? null,
                $data['Amount'] ?? null,
                $data['PaymentMethod'] ?? null,
                $paymentDate,
                $id
            ])) {
                if ($stmt->rowCount() > 0) {
                    sendResponse(null, "Payment updated successfully");
                } else {
                    sendResponse(null, "Payment not found", 404);
                }
            } else {
                $errorInfo = $stmt->errorInfo();
                sendResponse(null, "Failed to update payment: " . ($errorInfo[2] ?? "Database error"), 500);
            }
        } catch (Exception $e) {
            sendResponse(null, "Error updating payment: " . $e->getMessage(), 500);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Payment ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE PaymentID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Payment deleted successfully");
        } else {
            sendResponse(null, "Payment not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

