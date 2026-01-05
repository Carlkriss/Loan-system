# GitHub Secrets & Variables Configuration

This document lists all the secrets and variables needed for CI/CD pipelines.

## GitHub Environments

Create three environments in your repository settings:
1. **test** - Auto-deploy on merge to main
2. **staging** - Manual approval required
3. **production** - Manual approval required

### Setting Up Environments
1. Go to Repository → Settings → Environments
2. Click "New environment"
3. For staging and production:
   - Check "Required reviewers"
   - Add at least one reviewer
   - Optionally set "Wait timer" (e.g., 5 minutes)

---

## Required Secrets

### Per Environment (test, staging, production)

| Secret Name | Description | How to Get |
|-------------|-------------|------------|
| `AZURE_STATIC_WEB_APPS_API_TOKEN_{ENV}` | Deployment token for Static Web App | Azure Portal → Static Web App → Manage deployment token |
| `AZURE_FUNCTIONAPP_PUBLISH_PROFILE_DEVICES_{ENV}` | Devices API publish profile | Azure Portal → Function App → Get publish profile |
| `AZURE_FUNCTIONAPP_PUBLISH_PROFILE_LOANS_{ENV}` | Loans API publish profile | Azure Portal → Function App → Get publish profile |

### Global Secrets (Repository level)

| Secret Name | Description |
|-------------|-------------|
| `COSMOS_KEY` | Cosmos DB primary key |
| `SENDGRID_API_KEY` | SendGrid API key for email |
| `APPLICATIONINSIGHTS_CONNECTION_STRING` | App Insights connection string |

---

## Required Variables

### Global Variables (Repository level)

| Variable Name | Example Value | Description |
|---------------|---------------|-------------|
| `AUTH0_DOMAIN` | `yourapp.auth0.com` | Auth0 tenant domain |
| `AUTH0_CLIENT_ID` | `abc123...` | Auth0 SPA client ID |
| `AUTH0_AUDIENCE` | `https://campus-loan-api` | Auth0 API identifier |

### Per Environment Variables

#### Test Environment
| Variable Name | Example Value |
|---------------|---------------|
| `DEVICES_API_APP_NAME_TEST` | `campus-devices-test` |
| `LOANS_API_APP_NAME_TEST` | `campus-loans-test` |
| `DEVICES_API_URL_TEST` | `https://campus-devices-test.azurewebsites.net/api` |
| `LOANS_API_URL_TEST` | `https://campus-loans-test.azurewebsites.net/api` |

#### Staging Environment
| Variable Name | Example Value |
|---------------|---------------|
| `DEVICES_API_APP_NAME_STAGING` | `campus-devices-staging` |
| `LOANS_API_APP_NAME_STAGING` | `campus-loans-staging` |
| `DEVICES_API_URL_STAGING` | `https://campus-devices-staging.azurewebsites.net/api` |
| `LOANS_API_URL_STAGING` | `https://campus-loans-staging.azurewebsites.net/api` |

#### Production Environment
| Variable Name | Example Value |
|---------------|---------------|
| `DEVICES_API_APP_NAME_PRODUCTION` | `campus-devices-prod` |
| `LOANS_API_APP_NAME_PRODUCTION` | `campus-loans-prod` |
| `DEVICES_API_URL_PRODUCTION` | `https://campus-devices.azurewebsites.net/api` |
| `LOANS_API_URL_PRODUCTION` | `https://campus-loans.azurewebsites.net/api` |

---

## Azure Resources Required

### Per Environment

1. **Azure Static Web App**
   - For hosting the React frontend
   - SKU: Free (test) or Standard (staging/prod)

2. **Azure Function Apps (x2)**
   - Devices API
   - Loans API
   - Runtime: Node.js 20
   - Plan: Consumption (test) or Premium (staging/prod)

3. **Azure Cosmos DB**
   - Shared across environments OR separate per environment
   - Use different database names: `LoanSystem-test`, `LoanSystem-staging`, `LoanSystem`

4. **Application Insights**
   - One per environment for isolated monitoring

---

## Setting Up Azure Resources

### 1. Create Resource Group
```bash
az group create --name rg-campus-loan-{env} --location eastus
```

### 2. Create Static Web App
```bash
az staticwebapp create \
  --name campus-loan-frontend-{env} \
  --resource-group rg-campus-loan-{env} \
  --location eastus2 \
  --sku Free
```

### 3. Create Function Apps
```bash
# Create storage account first
az storage account create \
  --name campusloan{env}storage \
  --resource-group rg-campus-loan-{env} \
  --location eastus \
  --sku Standard_LRS

# Create Devices API Function App
az functionapp create \
  --name campus-devices-{env} \
  --resource-group rg-campus-loan-{env} \
  --consumption-plan-location eastus \
  --runtime node \
  --runtime-version 20 \
  --functions-version 4 \
  --storage-account campusloan{env}storage

# Create Loans API Function App
az functionapp create \
  --name campus-loans-{env} \
  --resource-group rg-campus-loan-{env} \
  --consumption-plan-location eastus \
  --runtime node \
  --runtime-version 20 \
  --functions-version 4 \
  --storage-account campusloan{env}storage
```

### 4. Configure Function App Settings
```bash
az functionapp config appsettings set \
  --name campus-devices-{env} \
  --resource-group rg-campus-loan-{env} \
  --settings \
    COSMOS_ENDPOINT="https://your-cosmos.documents.azure.com:443/" \
    COSMOS_KEY="@Microsoft.KeyVault(SecretUri=...)" \
    COSMOS_DATABASE_NAME="LoanSystem-{env}" \
    AUTH0_DOMAIN="yourapp.auth0.com" \
    AUTH0_AUDIENCE="https://campus-loan-api"
```

---

## GitHub CLI Commands

### Add Repository Secret
```bash
gh secret set SECRET_NAME --body "secret_value"
```

### Add Environment Secret
```bash
gh secret set SECRET_NAME --env production --body "secret_value"
```

### Add Repository Variable
```bash
gh variable set VARIABLE_NAME --body "variable_value"
```

### Add Environment Variable
```bash
gh variable set VARIABLE_NAME --env production --body "variable_value"
```

---

## Workflow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        CI Pipeline                           │
├─────────────────────────────────────────────────────────────┤
│  Push/PR → Lint → Test APIs → Build All → CI Complete       │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ (on main branch, CI success)
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                        CD Pipeline                           │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐   │
│  │     TEST     │───▶│   STAGING    │───▶│  PRODUCTION  │   │
│  │  (Auto)      │    │  (Approval)  │    │  (Approval)  │   │
│  └──────────────┘    └──────────────┘    └──────────────┘   │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```
