/**
 * Cosmos DB Client Configuration
 */
const { CosmosClient } = require('@azure/cosmos');

let cosmosClient = null;
let database = null;

/**
 * Initialize Cosmos DB client (singleton pattern)
 */
function getCosmosClient() {
  if (!cosmosClient) {
    const endpoint = process.env.COSMOS_ENDPOINT;
    const key = process.env.COSMOS_KEY;

    if (!endpoint || !key) {
      throw new Error('Cosmos DB configuration missing. Set COSMOS_ENDPOINT and COSMOS_KEY.');
    }

    cosmosClient = new CosmosClient({ endpoint, key });
  }
  return cosmosClient;
}

/**
 * Get database instance
 */
function getDatabase() {
  if (!database) {
    const client = getCosmosClient();
    const databaseName = process.env.COSMOS_DATABASE_NAME || 'LoanSystem';
    database = client.database(databaseName);
  }
  return database;
}

/**
 * Get a specific container
 * @param {string} containerId - Container name
 */
function getContainer(containerId) {
  const db = getDatabase();
  return db.container(containerId);
}

/**
 * Check if Cosmos DB connection is healthy
 */
async function checkConnection() {
  try {
    const db = getDatabase();
    await db.read();
    return { healthy: true };
  } catch (error) {
    return { 
      healthy: false, 
      error: error.message 
    };
  }
}

module.exports = {
  getCosmosClient,
  getDatabase,
  getContainer,
  checkConnection
};
