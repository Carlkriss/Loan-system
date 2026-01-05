# Campus Device Loan System - Deployment Guide

This guide walks you through deploying the Campus Device Loan System to Azure using GitHub Actions.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Azure Resources Setup](#azure-resources-setup)
3. [GitHub Repository Setup](#github-repository-setup)
4. [Configure Secrets & Variables](#configure-secrets--variables)
5. [Deploy to Test Environment](#deploy-to-test-environment)
6. [Deploy to Staging/Production](#deploy-to-stagingproduction)
7. [Verification](#verification)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Tools
- Azure CLI ([Install](https://docs.microsoft.com/cli/azure/install-azure-cli))
- GitHub CLI ([Install](https://cli.github.com/))
- Git
- Node.js 20.x or later

### Required Accounts
- Azure subscription (with Contributor access)
- GitHub account
- Auth0 account (already configured)

### Login to Services
```bash
# Azure CLI
az login
az account set --subscription "Your-Subscription-Name"

# GitHub CLI
gh auth login

# Verify
az account show
gh auth status
```

---

## Azure Resources Setup

### Step 1: Choose Your Environment
```bash
# Set environment variable (test, staging, or production)
export ENV="test"  # or staging, production
export LOCATION="eastus"
export RESOURCE_GROUP="rg-campus-loan-${ENV}"
```

### Step 2: Create Resource Group
```bash
az group create \
  --name $RESOURCE_GROUP \
  --location $LOCATION
```

### Step 3: Create Cosmos DB Account (Shared or Per-Environment)

**Option A: Shared Cosmos DB (Recommended for cost savings)**
```bash
# Create once, use different databases per environment
az cosmosdb create \
  --name campus-loan-cosmosdb \
  --resource-group $RESOURCE_GROUP \
  --locations regionName=$LOCATION \
  --default-consistency-level Session \
  --enable-free-tier true

# Get connection details
COSMOS_ENDPOINT=$(az cosmosdb show \
  --name campus-loan-cosmosdb \
  --resource-group $RESOURCE_GROUP \
  --query documentEndpoint -o tsv)

COSMOS_KEY=$(az cosmosdb keys list \
  --name campus-loan-cosmosdb \
  --resource-group $RESOURCE_GROUP \
  --query primaryMasterKey -o tsv)

echo "COSMOS_ENDPOINT: $COSMOS_ENDPOINT"
echo "COSMOS_KEY: $COSMOS_KEY"
```

**Option B: Separate Cosmos DB per environment**
```bash
az cosmosdb create \
  --name campus-loan-cosmosdb-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --locations regionName=$LOCATION \
  --default-consistency-level Session
```

### Step 4: Create Cosmos DB Database and Containers
```bash
# Create database
az cosmosdb sql database create \
  --account-name campus-loan-cosmosdb \
  --resource-group $RESOURCE_GROUP \
  --name LoanSystem-${ENV}

# Create DeviceModels container
az cosmosdb sql container create \
  --account-name campus-loan-cosmosdb \
  --resource-group $RESOURCE_GROUP \
  --database-name LoanSystem-${ENV} \
  --name DeviceModels \
  --partition-key-path "/modelId" \
  --throughput 400

# Create DeviceInstances container
az cosmosdb sql container create \
  --account-name campus-loan-cosmosdb \
  --resource-group $RESOURCE_GROUP \
  --database-name LoanSystem-${ENV} \
  --name DeviceInstances \
  --partition-key-path "/modelId" \
  --throughput 400

# Create Loans container
az cosmosdb sql container create \
  --account-name campus-loan-cosmosdb \
  --resource-group $RESOURCE_GROUP \
  --database-name LoanSystem-${ENV} \
  --name Loans \
  --partition-key-path "/loanId" \
  --throughput 400

# Create Waitlist container
az cosmosdb sql container create \
  --account-name campus-loan-cosmosdb \
  --resource-group $RESOURCE_GROUP \
  --database-name LoanSystem-${ENV} \
  --name Waitlist \
  --partition-key-path "/modelId" \
  --throughput 400
```

### Step 5: Create Storage Account (for Function Apps)
```bash
az storage account create \
  --name campusloan${ENV}storage \
  --resource-group $RESOURCE_GROUP \
  --location $LOCATION \
  --sku Standard_LRS \
  --kind StorageV2
```

### Step 6: Create Application Insights
```bash
az monitor app-insights component create \
  --app campus-loan-insights-${ENV} \
  --location $LOCATION \
  --resource-group $RESOURCE_GROUP \
  --application-type web

# Get connection string
APP_INSIGHTS_CONNECTION_STRING=$(az monitor app-insights component show \
  --app campus-loan-insights-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --query connectionString -o tsv)

echo "APP_INSIGHTS_CONNECTION_STRING: $APP_INSIGHTS_CONNECTION_STRING"
```

### Step 7: Create Devices API Function App
```bash
az functionapp create \
  --name campus-devices-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --consumption-plan-location $LOCATION \
  --runtime node \
  --runtime-version 20 \
  --functions-version 4 \
  --storage-account campusloan${ENV}storage \
  --os-type Linux

# Configure CORS
az functionapp cors add \
  --name campus-devices-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --allowed-origins "*"

# Configure app settings
az functionapp config appsettings set \
  --name campus-devices-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --settings \
    COSMOS_ENDPOINT="$COSMOS_ENDPOINT" \
    COSMOS_KEY="$COSMOS_KEY" \
    COSMOS_DATABASE_NAME="LoanSystem-${ENV}" \
    AUTH0_DOMAIN="YOUR_TENANT.auth0.com" \
    AUTH0_AUDIENCE="https://campus-loan-api" \
    APPLICATIONINSIGHTS_CONNECTION_STRING="$APP_INSIGHTS_CONNECTION_STRING" \
    WEBSITE_NODE_DEFAULT_VERSION="~20"
```

### Step 8: Create Loans API Function App
```bash
az functionapp create \
  --name campus-loans-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --consumption-plan-location $LOCATION \
  --runtime node \
  --runtime-version 20 \
  --functions-version 4 \
  --storage-account campusloan${ENV}storage \
  --os-type Linux

# Configure CORS
az functionapp cors add \
  --name campus-loans-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --allowed-origins "*"

# Configure app settings
az functionapp config appsettings set \
  --name campus-loans-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --settings \
    COSMOS_ENDPOINT="$COSMOS_ENDPOINT" \
    COSMOS_KEY="$COSMOS_KEY" \
    COSMOS_DATABASE_NAME="LoanSystem-${ENV}" \
    AUTH0_DOMAIN="YOUR_TENANT.auth0.com" \
    AUTH0_AUDIENCE="https://campus-loan-api" \
    SENDGRID_API_KEY="" \
    SENDGRID_FROM_EMAIL="noreply@campusloan.edu" \
    APPLICATIONINSIGHTS_CONNECTION_STRING="$APP_INSIGHTS_CONNECTION_STRING" \
    WEBSITE_NODE_DEFAULT_VERSION="~20"
```

### Step 9: Create Azure Static Web App
```bash
az staticwebapp create \
  --name campus-loan-frontend-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --location $LOCATION \
  --sku Free

# Get deployment token
STATIC_WEB_APP_TOKEN=$(az staticwebapp secrets list \
  --name campus-loan-frontend-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --query properties.apiKey -o tsv)

echo "STATIC_WEB_APP_TOKEN: $STATIC_WEB_APP_TOKEN"
```

### Step 10: Get Publish Profiles
```bash
# Devices API
az functionapp deployment list-publishing-profiles \
  --name campus-devices-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --xml > devices-api-publish-profile.xml

# Loans API
az functionapp deployment list-publishing-profiles \
  --name campus-loans-${ENV} \
  --resource-group $RESOURCE_GROUP \
  --xml > loans-api-publish-profile.xml

echo "✅ Publish profiles saved to local files"
echo "⚠️  Keep these files secure and delete after adding to GitHub"
```

### Step 11: Get API URLs
```bash
DEVICES_API_URL="https://campus-devices-${ENV}.azurewebsites.net/api"
LOANS_API_URL="https://campus-loans-${ENV}.azurewebsites.net/api"

echo "DEVICES_API_URL: $DEVICES_API_URL"
echo "LOANS_API_URL: $LOANS_API_URL"
```

---

## GitHub Repository Setup

### Step 1: Create GitHub Repository
```bash
# Create repository
gh repo create campus-device-loan-system \
  --public \
  --description "Campus Device Loan System with Azure Functions and React" \
  --clone

cd campus-device-loan-system

# Copy your project files
cp -r /path/to/your/project/* .

# Initial commit
git add .
git commit -m "Initial commit: Full stack loan system"
git branch -M main
git push -u origin main
```

### Step 2: Create GitHub Environments
```bash
# Create environments
gh api repos/:owner/:repo/environments/test -X PUT
gh api repos/:owner/:repo/environments/staging -X PUT
gh api repos/:owner/:repo/environments/production -X PUT
```

### Step 3: Configure Environment Protection Rules
```bash
# Staging - require 1 reviewer
gh api repos/:owner/:repo/environments/staging \
  -X PUT \
  -f prevent_self_review=true \
  -F reviewers[][type]=User \
  -F reviewers[][id]=YOUR_USER_ID

# Production - require 1 reviewer
gh api repos/:owner/:repo/environments/production \
  -X PUT \
  -f prevent_self_review=true \
  -F reviewers[][type]=User \
  -F reviewers[][id]=YOUR_USER_ID
```

---

## Configure Secrets & Variables

### Step 1: Add Repository-Level Secrets
```bash
# Cosmos DB Key (if sharing across environments)
gh secret set COSMOS_KEY --body "$COSMOS_KEY"

# SendGrid (optional)
gh secret set SENDGRID_API_KEY --body "YOUR_SENDGRID_KEY"

# Application Insights
gh secret set APPLICATIONINSIGHTS_CONNECTION_STRING --body "$APP_INSIGHTS_CONNECTION_STRING"
```

### Step 2: Add Environment-Specific Secrets
```bash
# For each environment (test, staging, production):
ENV="test"  # or staging, production

# Static Web App deployment token
gh secret set AZURE_STATIC_WEB_APPS_API_TOKEN_${ENV^^} \
  --env $ENV \
  --body "$(cat static-web-app-token-${ENV}.txt)"

# Devices API publish profile
gh secret set AZURE_FUNCTIONAPP_PUBLISH_PROFILE_DEVICES_${ENV^^} \
  --env $ENV \
  --body "$(cat devices-api-publish-profile.xml)"

# Loans API publish profile
gh secret set AZURE_FUNCTIONAPP_PUBLISH_PROFILE_LOANS_${ENV^^} \
  --env $ENV \
  --body "$(cat loans-api-publish-profile.xml)"
```

### Step 3: Add Repository Variables
```bash
# Auth0
gh variable set AUTH0_DOMAIN --body "YOUR_TENANT.auth0.com"
gh variable set AUTH0_CLIENT_ID --body "YOUR_CLIENT_ID"
gh variable set AUTH0_AUDIENCE --body "https://campus-loan-api"
```

### Step 4: Add Environment-Specific Variables
```bash
ENV="test"  # or staging, production

# Function App names
gh variable set DEVICES_API_APP_NAME_${ENV^^} \
  --env $ENV \
  --body "campus-devices-${ENV}"

gh variable set LOANS_API_APP_NAME_${ENV^^} \
  --env $ENV \
  --body "campus-loans-${ENV}"

# API URLs
gh variable set DEVICES_API_URL_${ENV^^} \
  --env $ENV \
  --body "https://campus-devices-${ENV}.azurewebsites.net/api"

gh variable set LOANS_API_URL_${ENV^^} \
  --env $ENV \
  --body "https://campus-loans-${ENV}.azurewebsites.net/api"
```

---

## Deploy to Test Environment

### Step 1: Trigger CI/CD Pipeline
```bash
# Make a change and push to main
git checkout main
echo "# Deployment Test" >> README.md
git add README.md
git commit -m "Trigger deployment"
git push origin main
```

### Step 2: Monitor CI Pipeline
```bash
# Watch workflow run
gh run watch

# Or view in browser
gh run view --web
```

### Step 3: Monitor CD Pipeline
- CI completes successfully
- CD pipeline automatically starts
- Deploys to **test** environment (no approval needed)

### Step 4: View Deployment
```bash
# Check deployment status
gh run list --workflow=cd.yml

# View specific run
gh run view <run-id>
```

---

## Deploy to Staging/Production

### Step 1: Manual Approval (Staging)
1. Go to GitHub repository → Actions
2. Click on the CD workflow run
3. Click "Review deployments"
4. Select **staging** environment
5. Click "Approve and deploy"

### Step 2: Wait for Staging Deployment
- Monitor deployment progress in Actions tab
- Wait for health checks to complete

### Step 3: Manual Approval (Production)
1. Repeat approval process for **production**
2. Click "Approve and deploy" for production

---

## Verification

### Step 1: Check Health Endpoints
```bash
# Test environment
curl https://campus-devices-test.azurewebsites.net/health
curl https://campus-loans-test.azurewebsites.net/health

# Should return: {"status":"healthy","service":"...","timestamp":"..."}
```

### Step 2: Check Readiness Endpoints
```bash
curl https://campus-devices-test.azurewebsites.net/ready
curl https://campus-loans-test.azurewebsites.net/ready

# Should return: {"status":"ready","checks":{"cosmosDb":"connected"}}
```

### Step 3: Test Public API
```bash
# Get device models (no auth required)
curl https://campus-devices-test.azurewebsites.net/api/models
```

### Step 4: Test Frontend
1. Navigate to Static Web App URL (shown in GitHub Actions)
2. Verify login with Auth0
3. Test device browsing
4. Test reservation flow (if logged in as student)

### Step 5: Check Application Insights
```bash
# View in Azure Portal
az monitor app-insights component show \
  --app campus-loan-insights-test \
  --resource-group rg-campus-loan-test
```

---

## Troubleshooting

### Issue: CI Pipeline Fails on Tests
```bash
# Run tests locally first
cd loans-api && npm test
cd devices-api && npm test

# Check for environment-specific issues
# Ensure all tests pass before pushing
```

### Issue: Function App Not Starting
```bash
# Check logs
az functionapp log tail \
  --name campus-devices-test \
  --resource-group rg-campus-loan-test

# Check configuration
az functionapp config appsettings list \
  --name campus-devices-test \
  --resource-group rg-campus-loan-test
```

### Issue: CORS Errors
```bash
# Add CORS origin
az functionapp cors add \
  --name campus-devices-test \
  --resource-group rg-campus-loan-test \
  --allowed-origins "https://your-static-web-app.azurestaticapps.net"
```

### Issue: Auth0 Login Not Working
1. Check Auth0 configuration in Azure Portal environment variables
2. Verify callback URLs in Auth0 dashboard
3. Add Static Web App URL to Auth0 allowed origins
4. Check browser console for specific errors

### Issue: Cosmos DB Connection Failed
```bash
# Verify connection string
az cosmosdb show \
  --name campus-loan-cosmosdb \
  --resource-group rg-campus-loan-test

# Check firewall rules
az cosmosdb update \
  --name campus-loan-cosmosdb \
  --resource-group rg-campus-loan-test \
  --enable-public-network true
```

### Issue: Deployment Timeout
```bash
# Increase timeout in workflow or redeploy
gh workflow run cd.yml
```

### View Deployment Logs
```bash
# Function App logs
az webapp log tail \
  --name campus-devices-test \
  --resource-group rg-campus-loan-test

# Static Web App logs (in Azure Portal)
# Go to: Static Web App → Monitoring → Log stream
```

---

## Post-Deployment Tasks

### 1. Seed Initial Data
```bash
# Run seeding script (if you have one)
cd loans-api
node scripts/seed-data.js
```

### 2. Configure Monitoring Alerts
```bash
# Create availability test
az monitor app-insights component create-availability-test \
  --resource-group rg-campus-loan-test \
  --application campus-loan-insights-test \
  --name "Health Check" \
  --url "https://campus-devices-test.azurewebsites.net/health" \
  --frequency 300 \
  --timeout 30
```

### 3. Set Up Custom Domain (Optional)
```bash
# Add custom domain to Static Web App
az staticwebapp hostname set \
  --name campus-loan-frontend-test \
  --resource-group rg-campus-loan-test \
  --hostname "loan.yourdomain.com"
```

### 4. Configure SendGrid (Optional)
```bash
# Add SendGrid API key
az functionapp config appsettings set \
  --name campus-loans-test \
  --resource-group rg-campus-loan-test \
  --settings SENDGRID_API_KEY="YOUR_KEY"
```

---

## Cleanup (When Done Testing)

### Delete Test Environment
```bash
ENV="test"
az group delete --name rg-campus-loan-${ENV} --yes --no-wait
```

### Delete All Environments
```bash
az group delete --name rg-campus-loan-test --yes --no-wait
az group delete --name rg-campus-loan-staging --yes --no-wait
az group delete --name rg-campus-loan-production --yes --no-wait
```

---

## Cost Estimation

### Free Tier (Test Environment)
- **Cosmos DB**: Free tier (1000 RU/s, 25GB)
- **Function Apps**: Consumption plan (1M requests free)
- **Static Web App**: Free tier
- **Application Insights**: First 5GB free
- **Estimated monthly cost**: $0-5

### Production (with traffic)
- **Cosmos DB**: ~$24/month (400 RU/s per container)
- **Function Apps**: ~$10-50/month depending on usage
- **Static Web App**: Free tier sufficient
- **Application Insights**: ~$2-10/month
- **Estimated monthly cost**: $40-100

---

## Quick Reference

### Useful Commands
```bash
# View all resources in environment
az resource list --resource-group rg-campus-loan-test -o table

# Restart Function App
az functionapp restart --name campus-devices-test --resource-group rg-campus-loan-test

# View GitHub workflow runs
gh run list

# View secrets/variables
gh secret list
gh variable list

# Stream Function App logs
az webapp log tail --name campus-devices-test --resource-group rg-campus-loan-test
```

### Important URLs
- GitHub Actions: `https://github.com/YOUR_ORG/campus-device-loan-system/actions`
- Azure Portal: `https://portal.azure.com`
- Application Insights: Portal → Application Insights → campus-loan-insights-{env}

---

## Support

For issues or questions:
1. Check GitHub Actions logs
2. Check Azure Function App logs
3. Check Application Insights errors
4. Review this deployment guide
5. Consult Azure documentation
