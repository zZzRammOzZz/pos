<?php
$table = "ItemCategory";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE CategoryID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Category retrieved successfully");
            } else {
                sendResponse(null, "Category not found", 404);
            }
        } else {
            $stmt = $db->query("SELECT * FROM $table ORDER BY CategoryName");
            $results = $stmt->fetchAll();
            sendResponse($results, "Categories retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['CategoryName']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (CategoryID, CategoryName) VALUES (?, ?)");
        if ($stmt->execute([$id, $data['CategoryName']])) {
            sendResponse(['CategoryID' => $id], "Category created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Category ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET CategoryName = ? WHERE CategoryID = ?");
        if ($stmt->execute([$data['CategoryName'] ?? null, $id])) {
            sendResponse(null, "Category updated successfully");
        } else {
            sendResponse(null, "Category not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Category ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE CategoryID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Category deleted successfully");
        } else {
            sendResponse(null, "Category not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

