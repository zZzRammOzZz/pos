<?php
$table = "ItemGroup";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE GroupID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Group retrieved successfully");
            } else {
                sendResponse(null, "Group not found", 404);
            }
        } else {
            $categoryId = $_GET['category_id'] ?? null;
            if ($categoryId) {
                $stmt = $db->prepare("SELECT * FROM $table WHERE CategoryID = ? ORDER BY GroupName");
                $stmt->execute([$categoryId]);
            } else {
                $stmt = $db->query("SELECT * FROM $table ORDER BY GroupName");
            }
            $results = $stmt->fetchAll();
            sendResponse($results, "Groups retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['GroupName', 'CategoryID']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (GroupID, CategoryID, GroupName) VALUES (?, ?, ?)");
        if ($stmt->execute([$id, $data['CategoryID'], $data['GroupName']])) {
            sendResponse(['GroupID' => $id], "Group created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Group ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET CategoryID = ?, GroupName = ? WHERE GroupID = ?");
        if ($stmt->execute([$data['CategoryID'] ?? null, $data['GroupName'] ?? null, $id])) {
            sendResponse(null, "Group updated successfully");
        } else {
            sendResponse(null, "Group not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Group ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE GroupID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Group deleted successfully");
        } else {
            sendResponse(null, "Group not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

