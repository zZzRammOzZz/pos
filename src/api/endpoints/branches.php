<?php
$table = "Branch";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE BranchID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Branch retrieved successfully");
            } else {
                sendResponse(null, "Branch not found", 404);
            }
        } else {
            $stmt = $db->query("SELECT * FROM $table ORDER BY BranchName");
            $results = $stmt->fetchAll();
            sendResponse($results, "Branches retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['BranchName']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (BranchID, BranchName, Address, City) VALUES (?, ?, ?, ?)");
        if ($stmt->execute([$id, $data['BranchName'], $data['Address'] ?? null, $data['City'] ?? null])) {
            sendResponse(['BranchID' => $id], "Branch created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Branch ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET BranchName = ?, Address = ?, City = ? WHERE BranchID = ?");
        if ($stmt->execute([$data['BranchName'] ?? null, $data['Address'] ?? null, $data['City'] ?? null, $id])) {
            sendResponse(null, "Branch updated successfully");
        } else {
            sendResponse(null, "Branch not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Branch ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE BranchID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Branch deleted successfully");
        } else {
            sendResponse(null, "Branch not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

