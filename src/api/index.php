<?php
// Set headers first, before any output
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Now include files
require_once '../config/database.php';
require_once 'helpers.php';

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Get request method and path
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Remove /api prefix if present
$path = preg_replace('#^/api#', '', $path);

// Clean up the path - remove leading/trailing slashes and split
$path = trim($path, '/');
$pathParts = $path ? explode('/', $path) : [];

// Get database connection
$database = new Database();
$db = $database->getConnection();

if (!$db) {
    sendResponse(null, "Database connection failed", 500);
}

// Route handling
$resource = $pathParts[0] ?? '';
$id = $pathParts[1] ?? null;
$action = $pathParts[2] ?? null;

try {
    switch ($resource) {
        case 'branches':
            require_once 'endpoints/branches.php';
            break;
        case 'employees':
            require_once 'endpoints/employees.php';
            break;
        case 'customers':
            require_once 'endpoints/customers.php';
            break;
        case 'categories':
            require_once 'endpoints/categories.php';
            break;
        case 'groups':
            require_once 'endpoints/groups.php';
            break;
        case 'sales-items':
            require_once 'endpoints/sales_items.php';
            break;
        case 'products':
            require_once 'endpoints/products.php';
            break;
        case 'inventory':
            require_once 'endpoints/inventory.php';
            break;
        case 'suppliers':
            require_once 'endpoints/suppliers.php';
            break;
        case 'purchase-orders':
            // Handle special actions like /api/purchase-orders/{id}/receive
            if ($id && $action === 'receive') {
                require_once 'endpoints/purchase_orders_receive.php';
            } else {
                require_once 'endpoints/purchase_orders.php';
            }
            break;
        case 'sales-orders':
            // Handle special actions like /api/sales-orders/{id}/void
            if ($id && $action === 'void') {
                require_once 'endpoints/sales_orders_void.php';
            } else {
                require_once 'endpoints/sales_orders.php';
            }
            break;
        case 'payments':
            // Handle special actions like /api/payments/{id}/refund
            if ($id && $action === 'refund') {
                require_once 'endpoints/payments_refund.php';
            } else {
                require_once 'endpoints/payments.php';
            }
            break;
        case 'layout-pages':
            require_once 'endpoints/layout_pages.php';
            break;
        case 'layout-buttons':
            require_once 'endpoints/layout_buttons.php';
            break;
        case 'reports':
            require_once 'endpoints/reports.php';
            break;
        case 'auth':
            require_once 'endpoints/auth.php';
            break;
        case '':
            // Root API endpoint - show available resources
            sendResponse([
                'available_endpoints' => [
                    'branches', 'employees', 'customers', 'categories', 'groups',
                    'sales-items', 'products', 'inventory', 'suppliers',
                    'purchase-orders', 'sales-orders', 'payments',
                    'layout-pages', 'layout-buttons', 'reports'
                ],
                'base_url' => '/api',
                'example' => '/api/branches'
            ], "POS System API - Available endpoints", 200);
            break;
        default:
            sendResponse([
                'error' => "Resource '$resource' not found",
                'available_endpoints' => [
                    'branches', 'employees', 'customers', 'categories', 'groups',
                    'sales-items', 'products', 'inventory', 'suppliers',
                    'purchase-orders', 'sales-orders', 'payments',
                    'layout-pages', 'layout-buttons'
                ]
            ], "Resource not found", 404);
    }
} catch (Exception $e) {
    sendResponse(null, "Server error", 500, $e->getMessage());
}

