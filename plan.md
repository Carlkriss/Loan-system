Here’s the “developer handoff” explanation that matches the diagrams and turns them into a clear Stage 3 build plan. I’m writing it like I’m briefing another programmer who will implement the system.

## What we are building

We are building a cloud native Campus Device Loan System deployed on Azure, with a React SPA frontend and two backend services running as Azure Functions. Auth is handled by Auth0 using OIDC and JWTs. Data is stored in Cosmos DB. The Loans service triggers email notifications through SendGrid (we can mock this first). We will instrument both services with structured logging, correlation IDs, health and readiness endpoints, and a basic metric plus an alert in Application Insights.

The system must demonstrate both functional requirements (browse, reserve, collect, return, notifications) and non functional requirements (security, concurrency, resilience, observability, CI/CD, config management, tests).

## Architecture summary linked to diagrams

Context diagram
Actors are Guest, Student, Staff.
They interact with the Campus Device Loan System.
Auth0 is the external identity provider.
SendGrid is the external email delivery provider.
Application Insights is used for logs, metrics, and alerts.

Container diagram
The system breaks down into:
Web Frontend (React SPA on Azure Static Web Apps)
Devices Service API (Azure Functions)
Loans Service API (Azure Functions)
Cosmos DB (NoSQL)
Auth0 and SendGrid as external systems
Application Insights for observability

Deployment diagram
Azure Static Web Apps hosts the frontend.
Two Azure Function apps host the APIs.
Cosmos DB stores system data.
Secrets are stored securely (Key Vault recommended, env vars minimum).
GitHub Actions handles CI and CD, auto deploy to Test, gated promotion to Staging or Prod.

## Core domain concepts and data model

We need to model device models, physical instances, loans/reservations, and waitlists.

Minimum data entities
DeviceModel
modelId
brand
modelName
category

DeviceInstance
deviceId
modelId
status: available, reserved, loaned
optional fields: currentLoanId

Loan
loanId
modelId
deviceId (once assigned)
userId or userEmail
reservedAt
collectedAt
dueAt
returnedAt
status: reserved, collected, returned

WaitlistEntry
modelId
userId or userEmail
createdAt

Note
You can also store availability as a per model counter, but if you do, the reservation endpoint must update it atomically.

## Required user flows

Guest flow
Can browse supported device models
No login required
This is just a public list of brand model category

Student flow
Login via Auth0
View models with available counts
Reserve a device model
Reservation must assign a return due date automatically, standard duration 2 days
Subscribe to be notified when a model becomes available
Receive email confirmations when device is collected and returned
If a model is not available, they can join the waitlist rather than reserving

Staff flow
Login via Auth0
Mark a reserved device as collected, store timestamp
Mark a collected device as returned, store timestamp
On return, system must notify waitlisted users for that model

## Security requirements

Auth stack
Auth0 OIDC Authorization Code with PKCE for the SPA
Backend APIs must validate JWT access tokens
JWT validation must check issuer, audience, signature

Roles and RBAC
JWT must include a role claim with values student or staff
Loans API must enforce RBAC
Student allowed
reserve
subscribe
Staff allowed
collect
return
If role is wrong, return 403
If token missing or invalid, return 401

TLS
All external traffic is HTTPS, which Azure services provide by default
Do not hardcode secrets, use env vars and ideally Key Vault

## Concurrency requirement (most important non functional)

Reservation must handle concurrency and must not overbook.

If two requests reserve the last available device model at the same time, only one can succeed.

Recommended implementation options on Cosmos DB
Option 1 ETag optimistic concurrency
Read a model availability document or a pool document that includes a version or ETag
Attempt conditional update using If Match
If it fails, return conflict or retry

Option 2 atomic allocation by device instance
Store DeviceInstance documents with status available
Reservation finds one available instance and updates it to reserved using a conditional write
This avoids counters but needs careful query and update logic

We also need a test or demo evidence that this works, ideally an integration test that sends concurrent reserve requests.

## Resilience requirements

We need graceful degradation and basic fault handling.

Minimum acceptable patterns
Timeouts and retries for any call from Loans API to email provider
If email sending fails, do not fail the entire return transaction
Instead log the failure with correlation ID and leave a record for retry or at least show the failure is handled

Self healing is mostly handled by Azure Functions restarting, but we should demonstrate readiness checks and not crashing on dependency failures.

## Observability requirements

We must provide evidence for:
Structured logs in JSON
Correlation IDs passed through requests, included in every log entry
Health and readiness endpoints
Simple metric
Simple alert

Implementation expectations
Every incoming request gets a correlation ID
If header x correlation id exists, reuse it
Otherwise generate a new one
Include it in responses and all logs
Health endpoint
GET slash health returns OK if process up
Readiness endpoint
GET slash ready checks Cosmos connectivity, returns OK or fail
Metric
Track reservation duration or request count
This can be a simple custom metric sent to App Insights

Alert
Create an Azure Monitor alert on 5xx rate, availability of ready endpoint, or a failed health check
We mainly need evidence that an alert exists and would trigger.

## Deployability and config requirements

We need automated build and deployment with env specific configuration.

Environments
Test environment deployed automatically on merge or push to main
Staging and or Production deployment must be gated by a manual approval step

Configuration
All services must read config via environment variables
Auth0 domain, audience, client ids, etc
Cosmos DB connection
SendGrid key
Environment label

No secrets committed to git.

## Testing requirements

We need automated unit tests and integration tests, executed in CI.

Minimum expected tests
Unit tests
Business rules
due date is now plus 2 days
RBAC checks allow or block
Return triggers notification logic

Integration tests
Devices API can read from Cosmos
Loans API reservation works end to end
Concurrency test for reservation is strongly recommended
even if simple

Mocks and fakes
Email provider should be mocked in tests and possibly mocked in early development
Then switch to real SendGrid for deployed demo.

## MVP scope for Stage 3

MVP containers
Devices Service API
Loans Service API
Web Frontend
Cosmos DB
Auth0 integration must work at least in deployed environments

Email
Start mocked, then real if time
But you must have evidence of notifications, either real emails or clearly captured fake output.

Observability
At least logs, correlation ID, health and readiness, one metric, one alert.

## API surface proposal

This is a simple set of endpoints that cover the scenario.

Devices Service API
GET slash api slash models
Public list of models brand model category
GET slash api slash models slash availability
Requires JWT, returns models with availableCount

Loans Service API
POST slash api slash reserve
Student only
Body includes modelId
Response includes reservation id and dueAt
POST slash api slash subscribe
Student only
Body includes modelId and email or use user profile
POST slash api slash collect
Staff only
Body includes reservationId
Marks collectedAt, sends confirmation
POST slash api slash return
Staff only
Body includes loanId
Marks returnedAt
Notifies waitlist and sends return confirmation

Health
GET slash health
GET slash ready
Optional GET slash metrics

## Build order for Stage 3 implementation

1 Create Cosmos DB schema and seed demo data
2 Implement Devices API plus tests plus health ready
3 Implement Loans API reservation logic with concurrency protection plus tests
4 Wire Auth0 end to end and enforce RBAC, capture 401 and 403 evidence
5 Build frontend pages to exercise flows and generate demo evidence
6 Add mocked email sender then swap to SendGrid real integration
7 Add observability instrumentation, metrics, and create an alert
8 Implement CI and CD with auto deploy to Test and gated promote

## Evidence we must capture during Stage 3

Screenshots or clips showing
Guest browse
Student login and reserve, due date set
Staff collect and return
403 forbidden when student tries staff endpoint or vice versa
Notification evidence on return for waitlist
CI pipeline run with tests
CD deploy to test and gate for staging or prod
Logs showing correlation ID across services
Health and readiness endpoints
Metric output and alert configured

If you want, tell me whether you are building the Functions in Node.js with the Azure Functions v4 programming model or using Express style. I can then turn this into a concrete repo skeleton with file names, endpoint stubs, environment variables list, and a test plan aligned to your marking criteria.
