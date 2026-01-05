# Loans API

Azure Functions API for managing device loans, reservations, and returns in the Campus Device Loan System.

## Features

- ✅ **Reserve devices** with automatic availability checking
- ✅ **ETag-based concurrency protection** prevents double-booking
- ✅ **Automatic retry** on concurrent conflicts
- ✅ **Status transitions**: available → reserved → collected → returned
- ✅ **Due date calculation** (2 days from reservation)

## Endpoints

### Loan Operations

- `POST /api/reserve` - Reserve an available device (Student)
- `POST /api/collect` - Mark reserved device as collected (Staff)
- `POST /api/return` - Mark collected device as returned (Staff)

### Health Checks

- `GET /health` - Health check (process running)
- `GET /ready` - Readiness check (Cosmos DB connection)

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your Cosmos DB credentials
   ```

3. **Run tests:**
   ```bash
   npm test
   ```

4. **Test full loan lifecycle:**
   ```bash
   node test-api-locally.js
   ```

5. **Test concurrency protection:**
   ```bash
   npm run test:concurrency
   ```

## Concurrency Protection

The API uses **ETag-based optimistic concurrency control** to prevent race conditions:

1. When reserving, the system reads an available device with its ETag
2. Updates the device status using `If-Match` header with the ETag
3. If another request modified the device first, returns 412 error
4. Automatically retries once with a new available device
5. Ensures only ONE user can reserve each device

### Testing Concurrency

Run the concurrency test to see this in action:

```bash
npm run test:concurrency
```

This simulates 5 users simultaneously trying to reserve the same device. Only one will succeed.

## API Request/Response Examples

### POST /api/reserve

**Request:**
```json
{
  "modelId": "model-001",
  "userId": "user123",
  "userEmail": "user@example.com"
}
```

**Response (201):**
```json
{
  "success": true,
  "loan": {
    "loanId": "uuid-here",
    "userId": "user123",
    "modelId": "model-001",
    "status": "reserved",
    "reservedAt": "2026-01-02T10:00:00.000Z",
    "dueAt": "2026-01-04T10:00:00.000Z"
  },
  "device": {
    "deviceId": "device-1",
    "brand": "Apple",
    "modelName": "MacBook Pro 14\"",
    "serialNumber": "ABC123"
  }
}
```

### POST /api/collect

**Request:**
```json
{
  "loanId": "uuid-here",
  "staffId": "staff123"
}
```

**Response (200):**
```json
{
  "success": true,
  "loan": {
    "loanId": "uuid-here",
    "status": "collected",
    "collectedAt": "2026-01-02T11:00:00.000Z",
    "collectedBy": "staff123"
  }
}
```

### POST /api/return

**Request:**
```json
{
  "loanId": "uuid-here",
  "staffId": "staff123"
}
```

**Response (200):**
```json
{
  "success": true,
  "loan": {
    "loanId": "uuid-here",
    "status": "returned",
    "returnedAt": "2026-01-03T09:00:00.000Z",
    "returnedBy": "staff123"
  }
}
```

## Status Transitions

```
available  ──reserve──>  reserved  ──collect──>  collected  ──return──>  returned
                                                                           │
                                                                           └──> (device back to available)
```

## Project Structure

```
loans-api/
├── src/
│   ├── config/
│   │   └── cosmosClient.js           # Cosmos DB client
│   ├── services/
│   │   └── loanService.js            # Business logic with concurrency protection
│   ├── functions/
│   │   ├── reserve.js                # POST /api/reserve
│   │   ├── collect.js                # POST /api/collect
│   │   ├── return.js                 # POST /api/return
│   │   ├── health.js                 # GET /health
│   │   └── ready.js                  # GET /ready
│   └── tests/
│       ├── loanService.test.js       # Unit tests
│       └── concurrency.test.manual.js # Concurrency test
├── test-api-locally.js                # Full lifecycle test
├── host.json
├── local.settings.json
└── package.json
```

## Configuration

### Environment Variables

- `COSMOS_ENDPOINT` - Cosmos DB endpoint URL
- `COSMOS_KEY` - Cosmos DB primary key
- `COSMOS_DATABASE_NAME` - Database name (default: LoanSystem)

### Cosmos DB Containers Used

- `DeviceInstances` - Individual devices and their status
- `Loans` - Loan records
- `DeviceModels` - Device model information (read-only)

## Development Notes

### Due Date Calculation

Default: 2 days from reservation time

```javascript
const calculateDueDate = () => {
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 2);
  return dueDate.toISOString();
};
```

### Error Handling

- **400** - Invalid request (missing fields, invalid status transition)
- **404** - Loan or device not found, no devices available
- **409** - Concurrency conflict (after retry exhausted)
- **500** - Internal server error

## Testing

Run all unit tests:
```bash
npm test
```

Test complete workflow:
```bash
node test-api-locally.js
```

Test concurrency protection:
```bash
npm run test:concurrency
```

## Next Steps

- **Stage 4:** Add JWT authentication and RBAC
- **Stage 6:** Add email notifications
- **Stage 7:** Add correlation IDs and observability
