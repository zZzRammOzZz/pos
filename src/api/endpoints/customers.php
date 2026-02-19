<?php
$table = "Customer";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE CustomerID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Customer retrieved successfully");
            } else {
                sendResponse(null, "Customer not found", 404);
            }
        } else {
            $stmt = $db->query("SELECT * FROM $table ORDER BY LastName, FirstName");
            $results = $stmt->fetchAll();
            sendResponse($results, "Customers retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (CustomerID, FirstName, LastName, Phone) VALUES (?, ?, ?, ?)");
        if ($stmt->execute([$id, $data['FirstName'] ?? null, $data['LastName'] ?? null, $data['Phone'] ?? null])) {
            sendResponse(['CustomerID' => $id], "Customer created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Customer ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET FirstName = ?, LastName = ?, Phone = ? WHERE CustomerID = ?");
        if ($stmt->execute([$data['FirstName'] ?? null, $data['LastName'] ?? null, $data['Phone'] ?? null, $id])) {
            sendResponse(null, "Customer updated successfully");
        } else {
            sendResponse(null, "Customer not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Customer ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE CustomerID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Customer deleted successfully");
        } else {
            sendResponse(null, "Customer not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

