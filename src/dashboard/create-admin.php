<?php
// Helper script to create an admin user
// Access this once via: http://localhost:8000/dashboard/create-admin.php
// Then delete this file for security

require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();

if (!$db) {
    die("Database connection failed");
}

// Check if admin already exists
$stmt = $db->prepare("SELECT EmployeeID FROM Employee WHERE Email = ?");
$stmt->execute(['admin@pos.com']);
$existing = $stmt->fetch();

if ($existing) {
    echo "<h2>Admin user already exists!</h2>";
    echo "<p>Email: admin@pos.com</p>";
    echo "<p>Password: admin123</p>";
    exit;
}

// Create a branch first (if needed)
$stmt = $db->prepare("SELECT BranchID FROM Branch LIMIT 1");
$stmt->execute();
$branch = $stmt->fetch();
$branchId = $branch['BranchID'] ?? null;

if (!$branchId) {
    // Create default branch
    $branchId = sprintf(
        '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        mt_rand(0, 0xffff), mt_rand(0, 0xffff),
        mt_rand(0, 0xffff),
        mt_rand(0, 0x0fff) | 0x4000,
        mt_rand(0, 0x3fff) | 0x8000,
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
    );
    
    $stmt = $db->prepare("INSERT INTO Branch (BranchID, BranchName, City) VALUES (?, ?, ?)");
    $stmt->execute([$branchId, 'Main Branch', 'Default City']);
}

// Create admin employee
$employeeId = sprintf(
    '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
    mt_rand(0, 0xffff), mt_rand(0, 0xffff),
    mt_rand(0, 0xffff),
    mt_rand(0, 0x0fff) | 0x4000,
    mt_rand(0, 0x3fff) | 0x8000,
    mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
);

// Hash password (use plain text for development, hash for production)
$password = 'admin123';
$passwordHash = password_hash($password, PASSWORD_DEFAULT);

$stmt = $db->prepare("
    INSERT INTO Employee (EmployeeID, FirstName, LastName, Email, PasswordHash, Position, BranchID, DateHired) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
");

$result = $stmt->execute([
    $employeeId,
    'Admin',
    'User',
    'admin@pos.com',
    $passwordHash,
    'Administrator',
    $branchId,
    date('Y-m-d')
]);

if ($result) {
    echo "<h2 style='color: green;'>Admin user created successfully!</h2>";
    echo "<div style='background: #f0f0f0; padding: 20px; border-radius: 8px; margin: 20px 0;'>";
    echo "<h3>Login Credentials:</h3>";
    echo "<p><strong>Email:</strong> admin@pos.com</p>";
    echo "<p><strong>Password:</strong> admin123</p>";
    echo "</div>";
    echo "<p style='color: red;'><strong>IMPORTANT:</strong> Delete this file (create-admin.php) after use for security!</p>";
} else {
    echo "<h2 style='color: red;'>Failed to create admin user</h2>";
}

