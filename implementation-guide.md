# Campus Device Loan System - Implementation Guide

## Stage 1: Project Setup & Database

### 1.1 Create Project Structure
- Create GitHub repository
- Set up three folders: `frontend`, `devices-api`, `loans-api`
- Initialize `package.json` for each service
- Create `.env.example` files listing required environment variables
- Add `.gitignore` to exclude `node_modules`, `.env`, and build outputs

### 1.2 Set Up Cosmos DB
- Create Azure Cosmos DB account (SQL API)
- Create database: `LoanSystem`
- Create containers:
  - `DeviceModels` (partition key: `/modelId`)
  - `DeviceInstances` (partition key: `/modelId`)
  - `Loans` (partition key: `/loanId`)
  - `Waitlist` (partition key: `/modelId`)
- Add sample data: 5-10 device models and 2-3 instances per model

### 1.3 Local Development Environment
- Install Azure Functions Core Tools
- Install Cosmos DB Emulator (optional, can use cloud)
- Set up environment variables for local development
- Verify connection to Cosmos DB works

---

## Stage 2: Devices API

### 2.1 Create Basic Endpoints
- Initialize Azure Functions project (Node.js v4 model)
- Implement `GET /api/models` - public list of device models
- Implement `GET /api/models/availability` - models with available counts
- Connect to Cosmos DB and query data

### 2.2 Add Health Endpoints
- Implement `GET /health` - returns OK if process is running
- Implement `GET /ready` - checks Cosmos DB connection, returns OK or error

### 2.3 Write Unit Tests
- Test that models endpoint returns correct format
- Test availability count logic
- Run tests locally and verify they pass

---

## Stage 3: Loans API Core Logic

### 3.1 Create Basic Endpoints (No Auth Yet)
- Initialize Azure Functions project
- Implement `POST /api/reserve`
  - Accept `modelId` in body
  - Find an available device instance
  - Update instance status to `reserved`
  - Create loan record with `dueAt` = now + 2 days
  - Return reservation details

### 3.2 Implement Collect and Return
- Implement `POST /api/collect`
  - Accept `loanId` in body
  - Update loan with `collectedAt` timestamp
  - Update device instance status to `loaned`
- Implement `POST /api/return`
  - Accept `loanId` in body
  - Update loan with `returnedAt` timestamp
  - Update device instance status to `available`

### 3.3 Add Concurrency Protection
- Use ETag-based optimistic concurrency on device instance updates
- When reserving: query available instance, update with `If-Match` header
- If conflict, return 409 error or retry once
- **Critical**: Write test that sends concurrent requests for last device

### 3.4 Add Health Endpoints
- Implement `GET /health` and `GET /ready`
- Ready endpoint checks Cosmos DB connection

---

## Stage 4: Authentication & Authorization ✅

### 4.1 Set Up Auth0 ✅
- Create Auth0 account and tenant
- Create SPA application for frontend
- Create API audience for backend
- Configure roles: `student` and `staff`
- Create test users with each role
- **Guide:** AUTH0_SETUP.md

### 4.2 Add JWT Validation to APIs ✅
- Installed `jsonwebtoken` and `jwks-rsa` packages
- Created middleware in `src/middleware/auth.js`
- JWKS client caches public keys
- Validates issuer, audience, and RS256 signature
- Returns 401 if token missing or invalid

### 4.3 Implement RBAC on Loans API ✅
- Extract role claim from JWT
- `POST /api/reserve` - student only
- `POST /api/subscribe` - student only
- `POST /api/collect` - staff only
- `POST /api/return` - staff only
- `GET /api/loans` - staff only (view all loans)
- `GET /api/loans/my` - any authenticated user
- `GET /api/subscriptions/my` - any authenticated user
- `DELETE /api/subscriptions/{id}` - owner only
- Return 403 if role doesn't match

### 4.4 Test Auth Flows ✅
- Test valid token allows access
- Test missing token returns 401
- Test wrong role returns 403
- Run: `node test-auth-locally.js` (15 tests pass)
- Auth0 configuration: see AUTH0_SETUP.md

---

## Stage 5: Frontend ✅

### 5.1 Create React App ✅
- Initialized React project with Vite
- Set up routing (React Router)
- Installed Auth0 React SDK (`@auth0/auth0-react`)
- Created basic layout with navigation

### 5.2 Build Pages ✅
- **Home** (public): Welcome page with login/signup options
- **Browse** (public): List device models (laptop, tablets, cameras, etc.)
- **Availability** (authenticated): Show models with available counts, reserve button
- **My Reservations** (student): View active reservations
- **Staff Dashboard** (staff): Collect and return devices

### 5.3 Integrate Auth0 ✅
- Login/logout buttons in Navbar
- Protected routes with ProtectedRoute component
- Role-based navigation (student vs staff views)
- JWT included in all authenticated API calls

### 5.4 Connect to APIs ✅
- `useApi` hook with all API methods
- Mock data fallback when APIs unavailable
- Proper error handling (401/403 messages)
- Due date displayed after successful reservation

### 5.5 Running the Frontend
```bash
cd frontend
npm run dev
# Opens at http://localhost:3001 (or 3000)
```

---

## Stage 6: Notifications & Waitlist ✅

### 6.1 Implement Waitlist ✅
- Added `POST /api/subscribe` endpoint (loans-api)
- Added `GET /api/subscriptions/my` endpoint
- Added `DELETE /api/subscriptions/{id}` endpoint
- Stored in Cosmos DB Waitlist container

### 6.2 Create Email Service ✅
- Created `src/services/emailService.js`
- Mock implementation logs to console (default)
- SendGrid integration when `SENDGRID_API_KEY` is set
- Email templates for: reservation, collection, return, waitlist

### 6.3 Wire Up Notifications ✅
- `reserve.js` → sends reservation confirmation email
- `collect.js` → sends collection confirmation email
- `return.js` → sends return confirmation + notifies waitlist
- Notifications are async (don't block API response)
- Waitlist: first person notified, entry marked as "notified"

### 6.4 Integrate Real SendGrid (Optional)
- Set `SENDGRID_API_KEY` in local.settings.json
- Set `SENDGRID_FROM_EMAIL` for sender address
- Automatic fallback to mock if SendGrid fails
- Errors logged but don't fail transactions

### 6.5 Test Results
- 24 unit tests passing (9 email tests added)
- Mock emails logged to console during development

---

## Stage 7: Observability ✅

### 7.1 Add Correlation IDs ✅
- Created `src/middleware/correlation.js` in both APIs
- `getCorrelationId(request)` - extracts `x-correlation-id` header or generates UUID v4
- `correlationHeaders(correlationId)` - creates response headers with correlation ID
- `createCorrelatedLogger(context, correlationId)` - structured JSON logger
- All endpoints updated to include correlation ID in:
  - Request/response logging
  - Response headers
  - Response body

### 7.2 Set Up Structured Logging ✅
- All logs output as JSON with fields:
  - `timestamp` - ISO 8601 format
  - `level` - INFO, WARN, ERROR, DEBUG
  - `correlationId` - unique request identifier
  - `message` - log message
  - Additional context fields as needed
- Application Insights SDK added to package.json
- `APPLICATIONINSIGHTS_CONNECTION_STRING` placeholder in local.settings.json
- Logs to console when App Insights not configured (local development)

### 7.3 Add Custom Metrics ✅
- Created `src/services/metricsService.js` in both APIs
- Metrics tracked:
  - `trackMetric(name, value, properties)` - generic metrics
  - `trackEvent(name, properties)` - custom events
  - `trackRequest(name, statusCode, durationMs, success)` - request tracking
  - `trackException(error, correlationId)` - exception tracking
  - Business metrics: `trackReservation`, `trackCollection`, `trackReturn`, `trackConcurrencyConflict`, `trackWaitlistSubscription`
- All main endpoints (reserve, collect, return) emit metrics
- Sends to Application Insights when configured, logs to console otherwise

### 7.4 Create Alert (Azure Portal)
To set up alerts in Azure:
1. Navigate to Application Insights resource
2. Go to Alerts → Create Alert Rule
3. Configure conditions:
   - 5xx error rate > 5% in 5 minutes
   - Failed requests > 10 in 5 minutes
   - Health check failures (custom availability test)
4. Add action group with email notification
5. Set severity and enable the rule

### 7.5 Test Results ✅
- 35 unit tests passing (10 observability tests added)
- Correlation IDs visible in all responses
- Structured JSON logs in terminal output

### 7.6 Files Created/Modified
- `loans-api/src/middleware/correlation.js` - NEW
- `loans-api/src/services/metricsService.js` - NEW
- `devices-api/src/middleware/correlation.js` - NEW
- `devices-api/src/services/metricsService.js` - NEW
- `loans-api/src/tests/observability.test.js` - NEW
- Updated: health.js, ready.js, reserve.js, collect.js, return.js, subscribe.js
- Updated: getModels.js, getAvailability.js (devices-api)

---

## Stage 8: Testing ✅

### 8.1 Unit Tests ✅
- **Due date calculation** - Tests in `loanService.test.js`:
  - Verifies due date is 2 days in the future
  - Validates ISO date string format
- **RBAC logic** - Tests in `auth.test.js`:
  - Role extraction from JWT
  - Student can reserve but not collect
  - Staff can collect but not reserve
  - Endpoint-specific access control (7 endpoints)
  - JWT expiration validation
- **Status transitions** - Tests in `statusTransitions.test.js`:
  - Device: available → reserved → loaned → available
  - Loan: reserved → collected → returned
  - Invalid transitions rejected
  - Terminal states (returned, cancelled)

### 8.2 Integration Tests ✅
- **Full flow tests** in `integration.test.js`:
  - Complete cycle: reserve → collect → return
  - Due date correctly set (+2 days)
  - User email stored for notifications
  - Staff ID recorded on collect
  - Device availability updated correctly
- **Error handling**:
  - No devices available throws error
  - Collecting non-reserved loan fails
  - Returning non-collected loan fails
- **Data consistency**:
  - Loan record contains device info
  - Timestamps recorded correctly

### 8.3 Concurrency Test ✅
- **Unit tests** in `concurrency.test.js`:
  - ETag format validation
  - Retry logic on 412 Precondition Failed
  - Max retries exhausted handling
  - Non-412 errors don't trigger retry
  - Race condition simulation (1 success, 4 failures)
  - If-Match header logic validation
- **Manual integration test** available:
  ```bash
  npm run test:concurrency
  ```
  - Sends 5 simultaneous requests for last device
  - Verifies exactly 1 succeeds

### 8.4 Auth Tests ✅
- **Token validation**:
  - Missing token returns 401
  - Invalid token returns 401
  - Expired token returns 401
  - Wrong role returns 403
- **RBAC tests** (all 7 protected endpoints):
  - Student: ✅ reserve, subscribe | ❌ collect, return, view all loans
  - Staff: ✅ collect, return, view all loans | ❌ reserve
  - Both: ✅ view own loans, view own subscriptions
- **JWT claims validation**:
  - Required claims: sub, iss, aud, exp, iat
  - Issuer matches Auth0 domain

### 8.5 Test Results ✅
```
loans-api:   93 tests passing (7 test suites)
devices-api:  6 tests passing (1 test suite)
─────────────────────────────────────
TOTAL:       99 tests passing
```

### 8.6 Test Files Created
- `loans-api/src/tests/statusTransitions.test.js` - 24 tests
- `loans-api/src/tests/integration.test.js` - 12 tests
- `loans-api/src/tests/concurrency.test.js` - 12 tests
- Enhanced `loans-api/src/tests/auth.test.js` - 25 tests total

### 8.7 Running Tests
```bash
# Run all tests for loans-api
cd loans-api && npm test

# Run all tests for devices-api  
cd devices-api && npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test -- statusTransitions.test.js
```

---

## Stage 9: CI/CD & Deployment ✅

### 9.1 Set Up GitHub Actions - CI ✅
- Created `.github/workflows/ci.yml`
- Triggers on push/PR to main and develop branches
- Jobs:
  - **lint** - Lint and format check for frontend
  - **test-devices-api** - Run 6 unit tests
  - **test-loans-api** - Run 93 unit tests
  - **build-frontend** - Build React app with Vite
  - **build-devices-api** - Package for deployment
  - **build-loans-api** - Package for deployment
  - **ci-complete** - Summary job
- Uploads test results and build artifacts
- Uses Node.js 20.x with npm caching

### 9.2 Set Up Deployment - CD ✅
- Created `.github/workflows/cd.yml`
- Triggers on successful CI (main branch only)
- Deployment targets:
  - **Frontend** → Azure Static Web Apps
  - **Devices API** → Azure Functions
  - **Loans API** → Azure Functions
- Includes health check verification after deployment
- Environment-specific builds with correct API URLs

### 9.3 Add Environment Gate ✅
- Three environments configured:
  | Environment | Approval | Auto-deploy |
  |-------------|----------|-------------|
  | test | ❌ None | ✅ Yes |
  | staging | ✅ Required | ❌ No |
  | production | ✅ Required | ❌ No |
- Manual approval step for staging and production
- Environment URLs shown in GitHub UI

### 9.4 Configure Environments ✅
- Created `.github/SECRETS_CONFIG.md` with full documentation
- Required secrets per environment:
  - `AZURE_STATIC_WEB_APPS_API_TOKEN_{ENV}`
  - `AZURE_FUNCTIONAPP_PUBLISH_PROFILE_DEVICES_{ENV}`
  - `AZURE_FUNCTIONAPP_PUBLISH_PROFILE_LOANS_{ENV}`
- Required variables:
  - Auth0: `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_AUDIENCE`
  - API URLs per environment
  - Function App names per environment
- Azure CLI commands for resource creation included

### 9.5 VS Code Configuration ✅
- `.vscode/launch.json` - Debug configurations
- `.vscode/tasks.json` - Build and run tasks
- Tasks include:
  - Start All Services (parallel)
  - Run All Tests
  - Install All Dependencies

### 9.6 Files Created
```
.github/
├── workflows/
│   ├── ci.yml              # CI pipeline
│   └── cd.yml              # CD pipeline
├── SECRETS_CONFIG.md       # Secrets documentation
└── pull_request_template.md

.vscode/
├── launch.json             # Debug configurations
└── tasks.json              # Build tasks

frontend/
└── staticwebapp.config.json  # SWA routing config
```

### 9.7 Pipeline Flow
```
Push/PR → CI Pipeline → [Tests Pass] → CD Pipeline
                                            │
                        ┌───────────────────┼───────────────────┐
                        ▼                   ▼                   ▼
                    Test (Auto)      Staging (Approval)   Prod (Approval)
```

### 9.8 Running Locally
```bash
# Start all services
# In VS Code: Ctrl+Shift+P → Tasks: Run Task → Start All Services

# Or manually:
cd devices-api && func start --port 7071 &
cd loans-api && func start --port 7072 &
cd frontend && npm run dev
```

---

## Stage 10: Evidence Collection

### 10.1 User Flow Screenshots
- [ ] Guest browsing device models
- [ ] Student login via Auth0
- [ ] Student viewing availability
- [ ] Student making reservation (show due date)
- [ ] Staff collecting device
- [ ] Staff returning device

### 10.2 Security Screenshots
- [ ] 401 response (missing/invalid token)
- [ ] 403 response (student trying staff endpoint)
- [ ] 403 response (staff trying student endpoint)

### 10.3 Notification Evidence
- [ ] Email on device collected
- [ ] Email on device returned
- [ ] Waitlist notification (real email or console output)

### 10.4 Observability Screenshots
- [ ] Logs showing correlation ID
- [ ] Health endpoint response
- [ ] Readiness endpoint response
- [ ] Custom metric in Application Insights
- [ ] Alert configuration in Azure Monitor

### 10.5 CI/CD Screenshots
- [ ] Pipeline run with tests passing
- [ ] Auto-deploy to Test
- [ ] Manual approval gate for Staging/Prod
- [ ] Successful deployment

---

## Quick Reference: Environment Variables

```
# Auth0
AUTH0_DOMAIN=your-tenant.auth0.com
AUTH0_AUDIENCE=https://your-api-identifier
AUTH0_CLIENT_ID=your-client-id

# Cosmos DB
COSMOS_ENDPOINT=https://your-account.documents.azure.com:443/
COSMOS_KEY=your-key
COSMOS_DATABASE=LoanSystem

# SendGrid
SENDGRID_API_KEY=your-sendgrid-key

# Environment
ENVIRONMENT=test|staging|prod
```

---

## Quick Reference: API Endpoints

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | /api/models | None | - | List device models |
| GET | /api/models/availability | JWT | Any | Models with counts |
| POST | /api/reserve | JWT | Student | Reserve a device |
| POST | /api/subscribe | JWT | Student | Join waitlist |
| POST | /api/collect | JWT | Staff | Mark collected |
| POST | /api/return | JWT | Staff | Mark returned |
| GET | /health | None | - | Health check |
| GET | /ready | None | - | Readiness check |
