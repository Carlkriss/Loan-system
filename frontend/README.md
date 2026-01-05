# Campus Device Loan System - Frontend

React-based Single Page Application for the Campus Device Loan System.

## Tech Stack

- React 18
- React Router v6
- Auth0 React SDK
- Vite (build tool)

## Project Structure

```
frontend/
├── src/
│   ├── components/       # Reusable UI components
│   │   ├── Navbar.jsx    # Navigation bar with auth
│   │   ├── ProtectedRoute.jsx # Route protection
│   │   ├── DeviceCard.jsx    # Device display card
│   │   └── LoanCard.jsx      # Loan/reservation card
│   ├── hooks/            # Custom React hooks
│   │   ├── useApi.js     # API calls hook
│   │   └── useRole.js    # Role checking hook
│   ├── pages/            # Page components
│   │   ├── Home.jsx      # Landing page
│   │   ├── Browse.jsx    # Public device listing
│   │   ├── Availability.jsx  # Reserve devices (student)
│   │   ├── MyReservations.jsx # View reservations (student)
│   │   ├── StaffDashboard.jsx # Manage loans (staff)
│   │   └── Unauthorized.jsx  # 403 error page
│   ├── App.jsx           # Main app with routes
│   └── main.jsx          # Entry point with providers
├── .env.example          # Environment variables template
└── package.json
```

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file from template:
```bash
cp .env.example .env
```

3. Configure environment variables:
```env
VITE_AUTH0_DOMAIN=your-tenant.auth0.com
VITE_AUTH0_CLIENT_ID=your-client-id
VITE_AUTH0_AUDIENCE=https://your-api-identifier
VITE_DEVICES_API_URL=http://localhost:7071
VITE_LOANS_API_URL=http://localhost:7072
```

4. Start development server:
```bash
npm run dev
```

## Auth0 Setup

1. Create an Auth0 account at https://auth0.com
2. Create a new Application (Single Page Application)
3. Configure Allowed Callback URLs: `http://localhost:3000`
4. Configure Allowed Logout URLs: `http://localhost:3000`
5. Configure Allowed Web Origins: `http://localhost:3000`
6. Create an API in Auth0 for the backend
7. Create roles: `student` and `staff`
8. Add role to token using Auth0 Rule or Action:

```javascript
// Auth0 Action - Add roles to token
exports.onExecutePostLogin = async (event, api) => {
  const namespace = 'https://loan-system';
  if (event.authorization) {
    api.idToken.setCustomClaim(`${namespace}/roles`, event.authorization.roles);
    api.accessToken.setCustomClaim(`${namespace}/roles`, event.authorization.roles);
  }
};
```

## User Flows

### Guest (No Login)
- View home page
- Browse device catalog

### Student
- Log in via Auth0
- View device availability
- Reserve available devices
- Subscribe to waitlist for unavailable devices
- View own reservations

### Staff
- Log in via Auth0
- View all active loans
- Mark devices as collected
- Mark devices as returned
- Search and filter loans

## API Integration

The frontend expects these API endpoints:

### Devices API
- `GET /api/models` - List all device models (public)
- `GET /api/models/availability` - Models with counts (auth required)

### Loans API
- `POST /api/reserve` - Reserve a device (student)
- `POST /api/subscribe` - Join waitlist (student)
- `GET /api/my-reservations` - Get user's reservations (student)
- `GET /api/loans` - Get all active loans (staff)
- `POST /api/collect` - Mark collected (staff)
- `POST /api/return` - Mark returned (staff)

## Build for Production

```bash
npm run build
```

Output will be in the `dist/` folder, ready for deployment to Azure Static Web Apps.
