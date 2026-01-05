/**
 * Device Service - Business logic for device operations
 */
const { getContainer } = require('../config/cosmosClient');

/**
 * Get all device models
 * @returns {Promise<Array>} List of device models
 */
async function getAllModels() {
  const container = getContainer('DeviceModels');
  
  const querySpec = {
    query: 'SELECT * FROM c'
  };

  const { resources: models } = await container.items
    .query(querySpec)
    .fetchAll();

  // Sort in-memory
  models.sort((a, b) => {
    if (a.brand !== b.brand) {
      return a.brand.localeCompare(b.brand);
    }
    return a.modelName.localeCompare(b.modelName);
  });

  return models;
}

/**
 * Get models with availability counts
 * @returns {Promise<Array>} Models with available instance counts
 */
async function getModelsWithAvailability() {
  // Get all device models
  const models = await getAllModels();

  // Get all device instances
  const instancesContainer = getContainer('DeviceInstances');
  const { resources: instances } = await instancesContainer.items
    .query('SELECT * FROM c')
    .fetchAll();

  // Calculate availability for each model
  const modelsWithAvailability = models.map(model => {
    const modelInstances = instances.filter(i => i.modelId === model.modelId);
    const availableCount = modelInstances.filter(i => i.status === 'available').length;
    const totalCount = modelInstances.length;

    return {
      ...model,
      availability: {
        available: availableCount,
        total: totalCount,
        isAvailable: availableCount > 0
      }
    };
  });

  return modelsWithAvailability;
}

/**
 * Get a specific device model by ID
 * @param {string} modelId 
 * @returns {Promise<Object|null>}
 */
async function getModelById(modelId) {
  const container = getContainer('DeviceModels');
  
  try {
    const { resource: model } = await container.item(modelId, modelId).read();
    return model;
  } catch (error) {
    if (error.code === 404) {
      return null;
    }
    throw error;
  }
}

module.exports = {
  getAllModels,
  getModelsWithAvailability,
  getModelById
};
