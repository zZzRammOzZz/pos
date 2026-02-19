# POS Desktop App Setup Guide

## Quick Start

1. **Install Dependencies**
   ```bash
   cd pos-app
   npm install
   ```

2. **Ensure Backend is Running**
   - The backend API should be running on `http://localhost:8000`
   - Start it using Docker: `docker-compose up` (from project root)

3. **Run the App**
   ```bash
   npm start
   ```

## Prerequisites Setup

Before using the POS app, ensure the following are configured in the dashboard:

### 1. Branches
- At least one branch must be created
- The app will use the first available branch

### 2. Employees
- At least one employee must be assigned to the branch
- The app uses the first employee as the default cashier
- Employees are required for creating sales orders

### 3. Products
- Products must be created with:
  - SalesItem (ItemName, SellingPrice)
  - Inventory (stock quantities)
  - Product variants if needed

### 4. Layout Pages
- Create layout pages in the dashboard (POS Layouts page)
- Assign layout pages to branches
- Add product buttons to layout pages with positions and sizes

### 5. Customers (Optional)
- Customers can be added on-the-fly during checkout
- Or pre-configured in the dashboard

## First Run Checklist

- [ ] Backend API is running and accessible
- [ ] At least one branch exists
- [ ] At least one employee exists for the branch
- [ ] Products are created and have inventory
- [ ] At least one layout page is created for the branch
- [ ] Layout page has product buttons configured

## Troubleshooting

### "No employees found"
- Go to dashboard → Employees
- Create at least one employee
- Assign the employee to a branch

### "No layout pages available"
- Go to dashboard → POS Layouts
- Create a new layout page
- Select the branch
- Add product buttons to the layout

### "Products not showing"
- Ensure products have SalesItem with ItemName
- Check that layout buttons reference valid ProductIDs
- Verify products have inventory

### "API connection failed"
- Check backend is running: `http://localhost:8000/api`
- Verify API base URL in Settings
- Check CORS settings on backend

## Building for Production

```bash
# Build for current platform
npm run build

# Build for specific platform
npm run build:win    # Windows installer
npm run build:mac    # macOS DMG
npm run build:linux  # Linux AppImage
```

Built files will be in the `dist/` directory.

