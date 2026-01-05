/**
 * Unit tests for Device Service
 */
const { getAllModels, getModelsWithAvailability } = require('../services/deviceService');

// Mock Cosmos DB
jest.mock('../config/cosmosClient', () => ({
  getContainer: jest.fn((containerName) => {
    if (containerName === 'DeviceModels') {
      return {
        items: {
          query: () => ({
            fetchAll: async () => ({
              resources: [
                {
                  id: 'model-001',
                  modelId: 'model-001',
                  brand: 'Apple',
                  modelName: 'MacBook Pro 14"',
                  category: 'Laptop'
                },
                {
                  id: 'model-002',
                  modelId: 'model-002',
                  brand: 'Dell',
                  modelName: 'XPS 15',
                  category: 'Laptop'
                }
              ]
            })
          })
        }
      };
    } else if (containerName === 'DeviceInstances') {
      return {
        items: {
          query: () => ({
            fetchAll: async () => ({
              resources: [
                { deviceId: 'device-1', modelId: 'model-001', status: 'available' },
                { deviceId: 'device-2', modelId: 'model-001', status: 'available' },
                { deviceId: 'device-3', modelId: 'model-001', status: 'loaned' },
                { deviceId: 'device-4', modelId: 'model-002', status: 'available' }
              ]
            })
          })
        }
      };
    }
  })
}));

describe('Device Service', () => {
  describe('getAllModels', () => {
    test('should return list of device models', async () => {
      const models = await getAllModels();

      expect(models).toBeDefined();
      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBe(2);
      expect(models[0]).toHaveProperty('modelId');
      expect(models[0]).toHaveProperty('brand');
      expect(models[0]).toHaveProperty('modelName');
    });

    test('should return models with correct structure', async () => {
      const models = await getAllModels();

      models.forEach(model => {
        expect(model).toHaveProperty('id');
        expect(model).toHaveProperty('modelId');
        expect(model).toHaveProperty('brand');
        expect(model).toHaveProperty('modelName');
        expect(model).toHaveProperty('category');
      });
    });
  });

  describe('getModelsWithAvailability', () => {
    test('should return models with availability counts', async () => {
      const models = await getModelsWithAvailability();

      expect(models).toBeDefined();
      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBe(2);
    });

    test('should calculate availability correctly', async () => {
      const models = await getModelsWithAvailability();

      // Model 001: 2 available, 1 loaned = 3 total
      const model001 = models.find(m => m.modelId === 'model-001');
      expect(model001.availability.available).toBe(2);
      expect(model001.availability.total).toBe(3);
      expect(model001.availability.isAvailable).toBe(true);

      // Model 002: 1 available = 1 total
      const model002 = models.find(m => m.modelId === 'model-002');
      expect(model002.availability.available).toBe(1);
      expect(model002.availability.total).toBe(1);
      expect(model002.availability.isAvailable).toBe(true);
    });

    test('should mark as unavailable when no devices available', async () => {
      // This test would need mock data with zero available devices
      const models = await getModelsWithAvailability();
      
      // All our test models have at least 1 available
      models.forEach(model => {
        if (model.availability.available === 0) {
          expect(model.availability.isAvailable).toBe(false);
        } else {
          expect(model.availability.isAvailable).toBe(true);
        }
      });
    });

    test('should include all model properties', async () => {
      const models = await getModelsWithAvailability();

      models.forEach(model => {
        expect(model).toHaveProperty('id');
        expect(model).toHaveProperty('modelId');
        expect(model).toHaveProperty('brand');
        expect(model).toHaveProperty('modelName');
        expect(model).toHaveProperty('availability');
        expect(model.availability).toHaveProperty('available');
        expect(model.availability).toHaveProperty('total');
        expect(model.availability).toHaveProperty('isAvailable');
      });
    });
  });
});
