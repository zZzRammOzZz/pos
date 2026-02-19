<?php
$table = "Supplier";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE SupplierID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Supplier retrieved successfully");
            } else {
                sendResponse(null, "Supplier not found", 404);
            }
        } else {
            $stmt = $db->query("SELECT * FROM $table ORDER BY SupplierName");
            $results = $stmt->fetchAll();
            sendResponse($results, "Suppliers retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (SupplierID, SupplierName, Phone) VALUES (?, ?, ?)");
        if ($stmt->execute([$id, $data['SupplierName'] ?? null, $data['Phone'] ?? null])) {
            sendResponse(['SupplierID' => $id], "Supplier created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Supplier ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET SupplierName = ?, Phone = ? WHERE SupplierID = ?");
        if ($stmt->execute([$data['SupplierName'] ?? null, $data['Phone'] ?? null, $id])) {
            sendResponse(null, "Supplier updated successfully");
        } else {
            sendResponse(null, "Supplier not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Supplier ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE SupplierID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Supplier deleted successfully");
        } else {
            sendResponse(null, "Supplier not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

