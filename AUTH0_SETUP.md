# Auth0 Setup Guide

## Step 1: Create Auth0 Account & Tenant

1. Go to [auth0.com](https://auth0.com) and sign up for a free account
2. Create a new tenant (e.g., `campus-loan-system`)

## Step 2: Create SPA Application (for Frontend)

1. Go to **Applications** → **Create Application**
2. Name: `Campus Loan Frontend`
3. Type: **Single Page Web Application**
4. Click **Create**

### Configure SPA Settings:
- **Allowed Callback URLs:** `http://localhost:5173, http://localhost:3000`
- **Allowed Logout URLs:** `http://localhost:5173, http://localhost:3000`
- **Allowed Web Origins:** `http://localhost:5173, http://localhost:3000`
- Click **Save Changes**

### Copy these values:
```
VITE_AUTH0_DOMAIN=your-tenant.auth0.com
VITE_AUTH0_CLIENT_ID=your-spa-client-id
```

## Step 3: Create API (for Backend)

1. Go to **Applications** → **APIs** → **Create API**
2. Name: `Campus Loan API`
3. Identifier: `https://campus-loan-api` (this is your audience)
4. Signing Algorithm: **RS256**
5. Click **Create**

### Copy this value:
```
AUTH0_AUDIENCE=https://campus-loan-api
```

## Step 4: Create Roles

1. Go to **User Management** → **Roles** → **Create Role**

### Create "student" role:
- Name: `student`
- Description: `Student who can reserve devices`

### Create "staff" role:
- Name: `staff`
- Description: `Staff who can collect and return devices`

## Step 5: Create Test Users

1. Go to **User Management** → **Users** → **Create User**

### Create Student User:
- Email: `student@test.com`
- Password: `TestPassword123!`
- Connection: Username-Password-Authentication
- After creation, go to **Roles** tab → **Assign Roles** → Select `student`

### Create Staff User:
- Email: `staff@test.com`
- Password: `TestPassword123!`
- Connection: Username-Password-Authentication
- After creation, go to **Roles** tab → **Assign Roles** → Select `staff`

## Step 6: Add Roles to Access Token

1. Go to **Actions** → **Flows** → **Login**
2. Click **+** → **Build Custom** → Name: `Add Roles to Token`
3. Add this code:

```javascript
exports.onExecutePostLogin = async (event, api) => {
  const namespace = 'https://campus-loan-api';
  
  if (event.authorization) {
    api.accessToken.setCustomClaim(`${namespace}/roles`, event.authorization.roles);
  }
};
```

4. Click **Deploy**
5. Drag the action into the Login flow and click **Apply**

## Step 7: Get Your Configuration Values

After setup, you should have:

```env
# Auth0 Domain (from any application settings)
AUTH0_DOMAIN=your-tenant.auth0.com

# API Audience (from API settings)
AUTH0_AUDIENCE=https://campus-loan-api

# SPA Client ID (from SPA application settings)
VITE_AUTH0_CLIENT_ID=your-spa-client-id
```

## Step 8: Update Environment Files

### For devices-api and loans-api:
Add to `local.settings.json`:
```json
{
  "Values": {
    "AUTH0_DOMAIN": "your-tenant.auth0.com",
    "AUTH0_AUDIENCE": "https://campus-loan-api"
  }
}
```

### For frontend:
Create `.env` file:
```env
VITE_AUTH0_DOMAIN=your-tenant.auth0.com
VITE_AUTH0_CLIENT_ID=your-spa-client-id
VITE_AUTH0_AUDIENCE=https://campus-loan-api
```

## Testing Your Setup

After completing all steps:

1. Get a test token using Auth0's API Explorer or the frontend login
2. The token should contain:
   - `iss`: `https://your-tenant.auth0.com/`
   - `aud`: `https://campus-loan-api`
   - `https://campus-loan-api/roles`: `["student"]` or `["staff"]`

## Quick Reference

| Value | Where to Find It | Used By |
|-------|------------------|---------|
| Domain | Settings → General | Frontend + Backend |
| Client ID | SPA App → Settings | Frontend only |
| Audience | API → Settings | Frontend + Backend |
| Roles | User → Roles tab | In JWT token |
