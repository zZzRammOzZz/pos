<?php
$table = "SalesItem";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE SalesItemID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Sales item retrieved successfully");
            } else {
                sendResponse(null, "Sales item not found", 404);
            }
        } else {
            $groupId = $_GET['group_id'] ?? null;
            if ($groupId) {
                $stmt = $db->prepare("SELECT * FROM $table WHERE GroupID = ? ORDER BY ItemName");
                $stmt->execute([$groupId]);
            } else {
                $stmt = $db->query("SELECT * FROM $table ORDER BY ItemName");
            }
            $results = $stmt->fetchAll();
            sendResponse($results, "Sales items retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['ItemName', 'GroupID']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (SalesItemID, GroupID, ItemName, Description) VALUES (?, ?, ?, ?)");
        if ($stmt->execute([$id, $data['GroupID'], $data['ItemName'], $data['Description'] ?? null])) {
            sendResponse(['SalesItemID' => $id], "Sales item created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Sales item ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET GroupID = ?, ItemName = ?, Description = ? WHERE SalesItemID = ?");
        if ($stmt->execute([$data['GroupID'] ?? null, $data['ItemName'] ?? null, $data['Description'] ?? null, $id])) {
            sendResponse(null, "Sales item updated successfully");
        } else {
            sendResponse(null, "Sales item not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Sales item ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE SalesItemID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Sales item deleted successfully");
        } else {
            sendResponse(null, "Sales item not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

