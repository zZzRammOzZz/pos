<?php
$table = "LayoutButton";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE ButtonID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Layout button retrieved successfully");
            } else {
                sendResponse(null, "Layout button not found", 404);
            }
        } else {
            $pageId = $_GET['page_id'] ?? null;
            if ($pageId) {
                $stmt = $db->prepare("SELECT * FROM $table WHERE PageID = ? ORDER BY Y, X");
                $stmt->execute([$pageId]);
            } else {
                $stmt = $db->query("SELECT * FROM $table ORDER BY PageID, Y, X");
            }
            $results = $stmt->fetchAll();
            sendResponse($results, "Layout buttons retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['PageID', 'ProductID']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (ButtonID, PageID, ProductID, X, Y, Width, Height, Color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        if ($stmt->execute([
            $id,
            $data['PageID'],
            $data['ProductID'],
            $data['X'] ?? 0,
            $data['Y'] ?? 0,
            $data['Width'] ?? 100,
            $data['Height'] ?? 50,
            $data['Color'] ?? null
        ])) {
            sendResponse(['ButtonID' => $id], "Layout button created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Layout button ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET PageID = ?, ProductID = ?, X = ?, Y = ?, Width = ?, Height = ?, Color = ? WHERE ButtonID = ?");
        if ($stmt->execute([
            $data['PageID'] ?? null,
            $data['ProductID'] ?? null,
            $data['X'] ?? null,
            $data['Y'] ?? null,
            $data['Width'] ?? null,
            $data['Height'] ?? null,
            $data['Color'] ?? null,
            $id
        ])) {
            sendResponse(null, "Layout button updated successfully");
        } else {
            sendResponse(null, "Layout button not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Layout button ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE ButtonID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Layout button deleted successfully");
        } else {
            sendResponse(null, "Layout button not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

