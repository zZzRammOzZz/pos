<?php
function sendResponse($data = null, $message = "", $statusCode = 200, $error = null) {
    http_response_code($statusCode);
    header('Content-Type: application/json');
    
    $response = [
        'success' => $statusCode >= 200 && $statusCode < 300,
        'message' => $message,
    ];
    
    if ($data !== null) {
        $response['data'] = $data;
    }
    
    if ($error !== null) {
        $response['error'] = $error;
    }
    
    echo json_encode($response, JSON_PRETTY_PRINT);
    exit;
}

function getRequestData() {
    $data = json_decode(file_get_contents('php://input'), true);
    return $data ?: [];
}

function validateRequired($data, $requiredFields) {
    $missing = [];
    foreach ($requiredFields as $field) {
        if (!isset($data[$field]) || $data[$field] === '') {
            $missing[] = $field;
        }
    }
    return $missing;
}

function generateUUID() {
    return sprintf(
        '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        mt_rand(0, 0xffff), mt_rand(0, 0xffff),
        mt_rand(0, 0xffff),
        mt_rand(0, 0x0fff) | 0x4000,
        mt_rand(0, 0x3fff) | 0x8000,
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
    );
}

// Business logic helper functions
function getProductPrice($db, $productId) {
    $stmt = $db->prepare("SELECT UnitPrice FROM Product WHERE ProductID = ?");
    $stmt->execute([$productId]);
    $product = $stmt->fetch();
    return $product ? (float)$product['UnitPrice'] : null;
}

function checkStockAvailability($db, $productId, $branchId, $requestedQuantity) {
    $stmt = $db->prepare("SELECT Quantity FROM Inventory WHERE ProductID = ? AND BranchID = ?");
    $stmt->execute([$productId, $branchId]);
    $inventory = $stmt->fetch();
    $available = $inventory ? (int)$inventory['Quantity'] : 0;
    return [
        'available' => $available,
        'requested' => (int)$requestedQuantity,
        'sufficient' => $available >= $requestedQuantity
    ];
}

function updateInventory($db, $productId, $branchId, $quantityChange, $operation = 'add') {
    // Check if inventory record exists
    $stmt = $db->prepare("SELECT InventoryID, Quantity FROM Inventory WHERE ProductID = ? AND BranchID = ?");
    $stmt->execute([$productId, $branchId]);
    $inventory = $stmt->fetch();
    
    if ($inventory) {
        // Update existing inventory
        $newQuantity = $operation === 'add' 
            ? $inventory['Quantity'] + $quantityChange 
            : $inventory['Quantity'] - $quantityChange;
        
        // Prevent negative inventory
        if ($newQuantity < 0) {
            return ['success' => false, 'message' => 'Insufficient stock available'];
        }
        
        $stmt = $db->prepare("UPDATE Inventory SET Quantity = ? WHERE InventoryID = ?");
        $stmt->execute([$newQuantity, $inventory['InventoryID']]);
        return ['success' => true, 'new_quantity' => $newQuantity];
    } else {
        // Create new inventory record if adding stock
        if ($operation === 'add' && $quantityChange > 0) {
            $inventoryId = generateUUID();
            $stmt = $db->prepare("INSERT INTO Inventory (InventoryID, ProductID, BranchID, Quantity) VALUES (?, ?, ?, ?)");
            $stmt->execute([$inventoryId, $productId, $branchId, $quantityChange]);
            return ['success' => true, 'new_quantity' => $quantityChange];
        }
        return ['success' => false, 'message' => 'Inventory record not found and cannot create with negative quantity'];
    }
}

function validateProductExists($db, $productId) {
    $stmt = $db->prepare("SELECT ProductID FROM Product WHERE ProductID = ?");
    $stmt->execute([$productId]);
    return $stmt->fetch() !== false;
}

