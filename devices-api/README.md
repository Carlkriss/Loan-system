# Devices API

Azure Functions API for managing device models and availability in the Campus Device Loan System.

## Endpoints

### Public Endpoints

- `GET /api/models` - List all device models
- `GET /api/models/availability` - List models with availability counts
- `GET /health` - Health check (process running)
- `GET /ready` - Readiness check (Cosmos DB connection)

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   - Copy `.env.example` to `.env`
   - Update with your Cosmos DB credentials
   - Or use `local.settings.json` for Azure Functions

3. **Run locally:**
   ```bash
   npm start
   ```

4. **Run tests:**
   ```bash
   npm test
   ```

## Configuration

### Environment Variables

- `COSMOS_ENDPOINT` - Cosmos DB endpoint URL
- `COSMOS_KEY` - Cosmos DB primary key
- `COSMOS_DATABASE_NAME` - Database name (default: LoanSystem)

### Cosmos DB Containers Used

- `DeviceModels` - Device model definitions
- `DeviceInstances` - Individual device instances

## Development

The API uses Azure Functions v4 programming model with Node.js.

### Project Structure

```
devices-api/
├── src/
│   ├── config/
│   │   └── cosmosClient.js       # Cosmos DB client setup
│   ├── services/
│   │   └── deviceService.js      # Business logic
│   ├── functions/
│   │   ├── getModels.js          # GET /api/models
│   │   ├── getAvailability.js    # GET /api/models/availability
│   │   ├── health.js             # GET /health
│   │   └── ready.js              # GET /ready
│   └── tests/
│       └── deviceService.test.js # Unit tests
├── host.json                      # Azure Functions host config
├── local.settings.json            # Local development settings
└── package.json
```

## Testing

Run unit tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

## Example Responses

### GET /api/models
```json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "id": "model-001",
      "modelId": "model-001",
      "brand": "Apple",
      "modelName": "MacBook Pro 14\"",
      "category": "Laptop",
      "description": "...",
      "specs": { ... }
    }
  ]
}
```

### GET /api/models/availability
```json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "id": "model-001",
      "modelId": "model-001",
      "brand": "Apple",
      "modelName": "MacBook Pro 14\"",
      "availability": {
        "available": 5,
        "total": 8,
        "isAvailable": true
      }
    }
  ]
}
```
