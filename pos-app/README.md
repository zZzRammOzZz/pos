# POS Desktop Application

A desktop Point of Sale application built with Electron that integrates with the POS System backend API.

## Features

- **Layout-Based Product Display**: Uses layout pages and buttons configured in the dashboard
- **Shopping Cart**: Add, remove, and modify items in the cart
- **Multiple Payment Methods**: Cash, Credit Card, Debit Card, Mobile Payment
- **Customer Management**: Select existing customers or add new ones
- **Receipt Generation**: Print receipts after completing sales
- **Real-time Updates**: Connects to the backend API for live data

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- The POS backend API running on `http://localhost:8000`

## Installation

1. Navigate to the `pos-app` directory:
```bash
cd pos-app
```

2. Install dependencies:
```bash
npm install
```

## Running the Application

### Development Mode

```bash
npm start
```

This will launch the Electron app in development mode with DevTools enabled.

### Building for Production

Build for your current platform:
```bash
npm run build
```

Build for specific platforms:
```bash
npm run build:win    # Windows
npm run build:mac    # macOS
npm run build:linux  # Linux
```

Built applications will be in the `dist` directory.

## Configuration

### API Base URL

The default API base URL is `http://localhost:8000/api`. You can change this in the Settings modal within the app, or modify it in `api.js`.

### Tax Rate

The default tax rate is 10%. This can be adjusted in the Settings modal.

## Usage

1. **Select Branch**: The app will automatically load the first available branch. Ensure branches are configured in the dashboard.

2. **Select Layout Page**: Choose a layout page from the dropdown to display product buttons configured in the dashboard.

3. **Add Products**: Click on product buttons to add them to the cart.

4. **Manage Cart**: 
   - Adjust quantities using +/- buttons
   - Remove items using the X button
   - Clear entire cart if needed

5. **Select Customer**: Choose an existing customer or add a new one.

6. **Select Payment Method**: Click on a payment method button (Cash, Card, etc.).

7. **Complete Sale**: Click "Complete Sale" to process the order and payment.

8. **Print Receipt**: After completing a sale, you can print the receipt.

## Project Structure

```
pos-app/
├── main.js          # Electron main process
├── preload.js       # Preload script for secure IPC
├── index.html       # Main application HTML
├── styles.css       # Application styles
├── app.js           # Main application logic
├── api.js           # API client
├── package.json     # Node.js dependencies and scripts
└── README.md        # This file
```

## API Integration

The app connects to the following API endpoints:

- `/api/layout-pages` - Get layout pages
- `/api/layout-buttons` - Get layout buttons for a page
- `/api/products` - Get product information
- `/api/customers` - Get and create customers
- `/api/sales-orders` - Create sales orders
- `/api/payments` - Create payment records
- `/api/branches` - Get branch information

## Development

### Adding Features

- **New API Endpoints**: Add methods to `api.js`
- **UI Components**: Modify `index.html` and `styles.css`
- **Business Logic**: Update `app.js`
- **Electron Features**: Modify `main.js` and `preload.js`

### Debugging

In development mode, DevTools are automatically opened. You can also manually open them:
- Windows/Linux: `Ctrl+Shift+I`
- macOS: `Cmd+Option+I`

## Troubleshooting

### App won't start
- Ensure Node.js is installed: `node --version`
- Install dependencies: `npm install`
- Check that the backend API is running on port 8000

### Can't connect to API
- Verify the backend is running: `http://localhost:8000/api`
- Check API base URL in Settings
- Verify CORS settings on the backend

### Layout pages not loading
- Ensure layout pages are created in the dashboard
- Verify the selected branch has layout pages
- Check browser console for API errors

## License

MIT

