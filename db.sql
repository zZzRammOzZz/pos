-- -------------------------------------------------------------
-- POS SYSTEM DATABASE (Minimal + Omega Item Structure)
-- -------------------------------------------------------------
-- Author: Rami Al Meraachly
-- Project: University POS System
-- -------------------------------------------------------------

-- Enable strict mode
SET FOREIGN_KEY_CHECKS = 0;

-- -------------------------------------------------------------
-- 1. Branch
-- -------------------------------------------------------------
CREATE TABLE Branch (
    BranchID CHAR(36) PRIMARY KEY,
    BranchName VARCHAR(100) NOT NULL,
    Address VARCHAR(255),
    City VARCHAR(100)
);

-- -------------------------------------------------------------
-- 2. Employee
-- -------------------------------------------------------------
CREATE TABLE Employee (
    EmployeeID CHAR(36) PRIMARY KEY,
    FirstName VARCHAR(100),
    LastName VARCHAR(100),
    Email VARCHAR(100),
    PasswordHash VARCHAR(255),
    Position VARCHAR(50),
    DateHired DATE,
    BranchID CHAR(36),
    FOREIGN KEY (BranchID) REFERENCES Branch(BranchID)
);

-- -------------------------------------------------------------
-- 3. Customer
-- -------------------------------------------------------------
CREATE TABLE Customer (
    CustomerID CHAR(36) PRIMARY KEY,
    FirstName VARCHAR(100),
    LastName VARCHAR(100),
    Phone VARCHAR(20)
);

-- -------------------------------------------------------------
-- 4. Item Category
-- -------------------------------------------------------------
CREATE TABLE ItemCategory (
    CategoryID CHAR(36) PRIMARY KEY,
    CategoryName VARCHAR(100) NOT NULL
);

-- -------------------------------------------------------------
-- 5. Item Group
-- -------------------------------------------------------------
CREATE TABLE ItemGroup (
    GroupID CHAR(36) PRIMARY KEY,
    CategoryID CHAR(36),
    GroupName VARCHAR(100) NOT NULL,
    FOREIGN KEY (CategoryID) REFERENCES ItemCategory(CategoryID)
);

-- -------------------------------------------------------------
-- 6. Sales Item (Parent Item)
-- -------------------------------------------------------------
CREATE TABLE SalesItem (
    SalesItemID CHAR(36) PRIMARY KEY,
    GroupID CHAR(36),
    ItemName VARCHAR(100) NOT NULL,
    Description VARCHAR(255),
    FOREIGN KEY (GroupID) REFERENCES ItemGroup(GroupID)
);

-- -------------------------------------------------------------
-- 7. Product (Variants)
-- -------------------------------------------------------------
CREATE TABLE Product (
    ProductID CHAR(36) PRIMARY KEY,
    SalesItemID CHAR(36),
    SKU VARCHAR(50),
    Variant VARCHAR(100),
    UnitPrice DECIMAL(10,2),
    Cost DECIMAL(10,2),
    FOREIGN KEY (SalesItemID) REFERENCES SalesItem(SalesItemID)
);

-- -------------------------------------------------------------
-- 8. Inventory
-- -------------------------------------------------------------
CREATE TABLE Inventory (
    InventoryID CHAR(36) PRIMARY KEY,
    ProductID CHAR(36),
    BranchID CHAR(36),
    Quantity INT DEFAULT 0,
    FOREIGN KEY (ProductID) REFERENCES Product(ProductID),
    FOREIGN KEY (BranchID) REFERENCES Branch(BranchID)
);

-- -------------------------------------------------------------
-- 9. Supplier
-- -------------------------------------------------------------
CREATE TABLE Supplier (
    SupplierID CHAR(36) PRIMARY KEY,
    SupplierName VARCHAR(100),
    Phone VARCHAR(20)
);

-- -------------------------------------------------------------
-- 10. Purchase Order
-- -------------------------------------------------------------
CREATE TABLE PurchaseOrder (
    PurchaseOrderID CHAR(36) PRIMARY KEY,
    SupplierID CHAR(36),
    OrderDate DATE,
    TotalAmount DECIMAL(10,2),
    FOREIGN KEY (SupplierID) REFERENCES Supplier(SupplierID)
);

-- -------------------------------------------------------------
-- 11. Purchase Order Detail
-- -------------------------------------------------------------
CREATE TABLE PurchaseOrderDetail (
    PurchaseOrderDetailID CHAR(36) PRIMARY KEY,
    PurchaseOrderID CHAR(36),
    ProductID CHAR(36),
    Quantity INT,
    UnitPrice DECIMAL(10,2),
    FOREIGN KEY (PurchaseOrderID) REFERENCES PurchaseOrder(PurchaseOrderID),
    FOREIGN KEY (ProductID) REFERENCES Product(ProductID)
);

-- -------------------------------------------------------------
-- 12. Sales Order
-- -------------------------------------------------------------
CREATE TABLE SalesOrder (
    SalesOrderID CHAR(36) PRIMARY KEY,
    CustomerID CHAR(36),
    EmployeeID CHAR(36),
    BranchID CHAR(36),
    OrderDate DATETIME,
    TotalAmount DECIMAL(10,2),
    FOREIGN KEY (CustomerID) REFERENCES Customer(CustomerID),
    FOREIGN KEY (EmployeeID) REFERENCES Employee(EmployeeID),
    FOREIGN KEY (BranchID) REFERENCES Branch(BranchID)
);

-- -------------------------------------------------------------
-- 13. Sales Order Detail
-- -------------------------------------------------------------
CREATE TABLE SalesOrderDetail (
    DetailID CHAR(36) PRIMARY KEY,
    SalesOrderID CHAR(36),
    ProductID CHAR(36),
    Quantity INT,
    UnitPrice DECIMAL(10,2),
    FOREIGN KEY (SalesOrderID) REFERENCES SalesOrder(SalesOrderID),
    FOREIGN KEY (ProductID) REFERENCES Product(ProductID)
);

-- -------------------------------------------------------------
-- 14. Payment
-- -------------------------------------------------------------
CREATE TABLE Payment (
    PaymentID CHAR(36) PRIMARY KEY,
    SalesOrderID CHAR(36),
    Amount DECIMAL(10,2),
    PaymentMethod VARCHAR(50),
    PaymentDate DATETIME,
    FOREIGN KEY (SalesOrderID) REFERENCES SalesOrder(SalesOrderID)
);

-- -------------------------------------------------------------
-- 15. Layout Page (POS Custom Screen)
-- -------------------------------------------------------------
CREATE TABLE LayoutPage (
    PageID CHAR(36) PRIMARY KEY,
    PageName VARCHAR(100),
    BranchID CHAR(36),
    FOREIGN KEY (BranchID) REFERENCES Branch(BranchID)
);

-- -------------------------------------------------------------
-- 16. Layout Button (POS Item Buttons)
-- -------------------------------------------------------------
CREATE TABLE LayoutButton (
    ButtonID CHAR(36) PRIMARY KEY,
    PageID CHAR(36),
    ProductID CHAR(36),
    X INT,
    Y INT,
    Width INT,
    Height INT,
    Color VARCHAR(20),
    FOREIGN KEY (PageID) REFERENCES LayoutPage(PageID),
    FOREIGN KEY (ProductID) REFERENCES Product(ProductID)
);

SET FOREIGN_KEY_CHECKS = 1;
