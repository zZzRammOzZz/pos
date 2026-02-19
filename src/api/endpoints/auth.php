<?php
// Authentication endpoint
// For /api/auth/login, $id will be 'login'
// For /api/auth/verify, $id will be 'verify'
$action = $id ?? $_GET['action'] ?? null;

switch ($method) {
    case 'POST':
        if ($action === 'login' || ($action === null && !isset($_GET['action']))) {
            try {
                $data = getRequestData();
                $missing = validateRequired($data, ['Email', 'PasswordHash']);
                if ($missing) {
                    sendResponse(null, "Email and password are required", 400);
                }
                
                // Find employee by email
                $stmt = $db->prepare("
                    SELECT e.EmployeeID, e.FirstName, e.LastName, e.Email, e.PasswordHash, e.Position, e.BranchID, b.BranchName
                    FROM Employee e
                    LEFT JOIN Branch b ON e.BranchID = b.BranchID
                    WHERE e.Email = ?
                ");
                $stmt->execute([$data['Email']]);
                $employee = $stmt->fetch();
                
                if (!$employee) {
                    sendResponse(null, "Invalid email or password", 401);
                }
                
                // Verify password
                $passwordValid = false;
                
                // Check if password is hashed (starts with $2y$ or similar)
                if (strpos($employee['PasswordHash'], '$2y$') === 0 || strpos($employee['PasswordHash'], '$2a$') === 0) {
                    // Password is hashed, use password_verify
                    if (password_verify($data['PasswordHash'], $employee['PasswordHash'])) {
                        $passwordValid = true;
                    }
                } else {
                    // Plain text password (for development/testing)
                    if ($employee['PasswordHash'] === $data['PasswordHash']) {
                        $passwordValid = true;
                    }
                }
                
                if (!$passwordValid) {
                    sendResponse(null, "Invalid email or password", 401);
                }
                
                // Create session token (simple UUID for now, in production use JWT)
                $sessionToken = generateUUID();
                
                // Return user info (without password)
                unset($employee['PasswordHash']);
                $employee['session_token'] = $sessionToken;
                
                sendResponse([
                    'user' => $employee,
                    'token' => $sessionToken
                ], "Login successful", 200);
            } catch (Exception $e) {
                error_log("Login error: " . $e->getMessage());
                sendResponse(null, "Server error during login", 500, $e->getMessage());
            }
        } elseif ($action === 'logout') {
            // In production, invalidate the session token
            sendResponse(null, "Logged out successfully", 200);
        } elseif ($action === 'verify') {
            // Verify session token
            $data = getRequestData();
            $token = $data['token'] ?? $_GET['token'] ?? null;
            
            if (!$token) {
                sendResponse(null, "Token required", 400);
            }
            
            // In production, verify token from database/Redis
            // For now, we'll just return success if token exists
            sendResponse(['valid' => true], "Token is valid", 200);
        }
        break;

    case 'GET':
        if ($action === 'me' || $action === 'verify') {
            // Get current user from session
            // This would typically check the session token
            sendResponse(null, "Please provide authentication token", 401);
        }
        break;

    default:
        sendResponse(null, "Method not allowed", 405);
}

