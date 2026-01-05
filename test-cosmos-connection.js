/**
 * Test script to verify Cosmos DB connection
 * Run: node test-cosmos-connection.js
 */

require('dotenv').config();
const { CosmosClient } = require('@azure/cosmos');

async function testConnection() {
  console.log('🔍 Testing Cosmos DB Connection...\n');

  // Get credentials from environment variables
  const endpoint = process.env.COSMOS_ENDPOINT;
  const key = process.env.COSMOS_KEY;
  const databaseName = process.env.COSMOS_DATABASE_NAME || 'LoanSystem';

  // Validate environment variables
  if (!endpoint || !key) {
    console.error('❌ ERROR: Missing Cosmos DB credentials!');
    console.error('Please set COSMOS_ENDPOINT and COSMOS_KEY in .env file\n');
    console.log('Expected format:');
    console.log('COSMOS_ENDPOINT=https://your-account.documents.azure.com:443/');
    console.log('COSMOS_KEY=your-primary-key-here');
    process.exit(1);
  }

  console.log(`📍 Endpoint: ${endpoint}`);
  console.log(`📊 Database: ${databaseName}\n`);

  try {
    // Create Cosmos DB client
    const client = new CosmosClient({ endpoint, key });

    // Test 1: Connect to account
    console.log('✓ Creating client...');
    const { resources: databases } = await client.databases.readAll().fetchAll();
    console.log(`✓ Connected! Found ${databases.length} database(s)`);

    // Test 2: Check if our database exists
    console.log(`\n✓ Checking for "${databaseName}" database...`);
    const { database } = await client.databases.createIfNotExists({ id: databaseName });
    console.log(`✓ Database "${databaseName}" exists!`);

    // Test 3: List containers
    console.log('\n✓ Listing containers...');
    const { resources: containers } = await database.containers.readAll().fetchAll();
    
    if (containers.length === 0) {
      console.log('⚠️  No containers found. You need to create:');
      console.log('   - DeviceModels (partition key: /modelId)');
      console.log('   - DeviceInstances (partition key: /modelId)');
      console.log('   - Loans (partition key: /loanId)');
      console.log('   - Waitlist (partition key: /modelId)');
    } else {
      console.log(`✓ Found ${containers.length} container(s):`);
      containers.forEach(container => {
        console.log(`   - ${container.id}`);
      });
    }

    // Test 4: Test a simple query on DeviceModels (if exists)
    const devicesContainer = containers.find(c => c.id === 'DeviceModels');
    if (devicesContainer) {
      console.log('\n✓ Testing query on DeviceModels...');
      const container = database.container('DeviceModels');
      const { resources: items } = await container.items
        .query('SELECT * FROM c')
        .fetchAll();
      console.log(`✓ Query successful! Found ${items.length} device model(s)`);
      
      if (items.length > 0) {
        console.log('\nSample device:');
        console.log(JSON.stringify(items[0], null, 2));
      }
    }

    console.log('\n✅ SUCCESS: Cosmos DB connection is working!\n');

  } catch (error) {
    console.error('\n❌ ERROR: Failed to connect to Cosmos DB');
    console.error('Error details:', error.message);
    
    if (error.code === 401) {
      console.error('\n💡 This is an authentication error. Check:');
      console.error('   1. Your COSMOS_KEY is correct');
      console.error('   2. The key has not been regenerated in Azure Portal');
    } else if (error.code === 'ENOTFOUND') {
      console.error('\n💡 Cannot reach the endpoint. Check:');
      console.error('   1. Your COSMOS_ENDPOINT is correct');
      console.error('   2. Your internet connection');
      console.error('   3. Firewall settings on Cosmos DB account');
    }
    
    console.error('\n');
    process.exit(1);
  }
}

// Run the test
testConnection();
