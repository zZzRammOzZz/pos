<?php
$table = "LayoutPage";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE PageID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Layout page retrieved successfully");
            } else {
                sendResponse(null, "Layout page not found", 404);
            }
        } else {
            $branchId = $_GET['branch_id'] ?? null;
            if ($branchId) {
                $stmt = $db->prepare("SELECT * FROM $table WHERE BranchID = ? ORDER BY PageName");
                $stmt->execute([$branchId]);
            } else {
                $stmt = $db->query("SELECT * FROM $table ORDER BY PageName");
            }
            $results = $stmt->fetchAll();
            sendResponse($results, "Layout pages retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['PageName', 'BranchID']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (PageID, PageName, BranchID) VALUES (?, ?, ?)");
        if ($stmt->execute([$id, $data['PageName'], $data['BranchID']])) {
            sendResponse(['PageID' => $id], "Layout page created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Layout page ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET PageName = ?, BranchID = ? WHERE PageID = ?");
        if ($stmt->execute([$data['PageName'] ?? null, $data['BranchID'] ?? null, $id])) {
            sendResponse(null, "Layout page updated successfully");
        } else {
            sendResponse(null, "Layout page not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Layout page ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE PageID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Layout page deleted successfully");
        } else {
            sendResponse(null, "Layout page not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

