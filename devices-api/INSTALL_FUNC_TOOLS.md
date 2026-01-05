# Installing Azure Functions Core Tools

Azure Functions Core Tools is required to run Azure Functions locally.

## Windows Installation

### Option 1: Using npm (Recommended)
```bash
npm install -g azure-functions-core-tools@4 --unsafe-perm true
```

### Option 2: Using Chocolatey
```bash
choco install azure-functions-core-tools
```

### Option 3: Using MSI Installer
1. Download from: https://github.com/Azure/azure-functions-core-tools/releases
2. Download the latest v4 `.msi` file for Windows
3. Run the installer

## Verify Installation

After installation, verify it works:
```bash
func --version
```

You should see version 4.x.x

## Alternative: Test Without Azure Functions Runtime

If you can't install Azure Functions Core Tools right now, you can still test the API logic:

```bash
# Test the service layer directly
node test-api-locally.js

# Run unit tests
npm test
```

This validates that:
- Cosmos DB connection works
- Business logic is correct
- All endpoints would function properly

## Running the Functions

Once installed:
```bash
npm start
```

The API will be available at:
- http://localhost:7071/api/models
- http://localhost:7071/api/models/availability
- http://localhost:7071/health
- http://localhost:7071/ready
