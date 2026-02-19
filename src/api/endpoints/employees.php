<?php
$table = "Employee";

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("SELECT * FROM $table WHERE EmployeeID = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                sendResponse($result, "Employee retrieved successfully");
            } else {
                sendResponse(null, "Employee not found", 404);
            }
        } else {
            $branchId = $_GET['branch_id'] ?? null;
            if ($branchId) {
                $stmt = $db->prepare("SELECT * FROM $table WHERE BranchID = ? ORDER BY LastName, FirstName");
                $stmt->execute([$branchId]);
            } else {
                $stmt = $db->query("SELECT * FROM $table ORDER BY LastName, FirstName");
            }
            $results = $stmt->fetchAll();
            sendResponse($results, "Employees retrieved successfully");
        }
        break;

    case 'POST':
        $data = getRequestData();
        $missing = validateRequired($data, ['FirstName', 'LastName', 'Email', 'PasswordHash']);
        if ($missing) {
            sendResponse(null, "Missing required fields: " . implode(', ', $missing), 400);
        }
        
        $id = generateUUID();
        $stmt = $db->prepare("INSERT INTO $table (EmployeeID, FirstName, LastName, Email, PasswordHash, Position, DateHired, BranchID) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        if ($stmt->execute([
            $id,
            $data['FirstName'],
            $data['LastName'],
            $data['Email'],
            $data['PasswordHash'],
            $data['Position'] ?? null,
            $data['DateHired'] ?? null,
            $data['BranchID'] ?? null
        ])) {
            sendResponse(['EmployeeID' => $id], "Employee created successfully", 201);
        }
        break;

    case 'PUT':
        if (!$id) {
            sendResponse(null, "Employee ID required", 400);
        }
        $data = getRequestData();
        $stmt = $db->prepare("UPDATE $table SET FirstName = ?, LastName = ?, Email = ?, PasswordHash = ?, Position = ?, DateHired = ?, BranchID = ? WHERE EmployeeID = ?");
        if ($stmt->execute([
            $data['FirstName'] ?? null,
            $data['LastName'] ?? null,
            $data['Email'] ?? null,
            $data['PasswordHash'] ?? null,
            $data['Position'] ?? null,
            $data['DateHired'] ?? null,
            $data['BranchID'] ?? null,
            $id
        ])) {
            sendResponse(null, "Employee updated successfully");
        } else {
            sendResponse(null, "Employee not found", 404);
        }
        break;

    case 'DELETE':
        if (!$id) {
            sendResponse(null, "Employee ID required", 400);
        }
        $stmt = $db->prepare("DELETE FROM $table WHERE EmployeeID = ?");
        if ($stmt->execute([$id])) {
            sendResponse(null, "Employee deleted successfully");
        } else {
            sendResponse(null, "Employee not found", 404);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

