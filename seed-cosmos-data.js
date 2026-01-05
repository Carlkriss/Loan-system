/**
 * Seed initial data to Cosmos DB
 * Run: npm run seed-data
 */

require('dotenv').config();
const { CosmosClient } = require('@azure/cosmos');

const DEVICE_MODELS = [
  {
    id: 'model-001',
    modelId: 'model-001',
    brand: 'Apple',
    modelName: 'MacBook Pro 14"',
    category: 'Laptop',
    description: '14-inch Retina display, M3 Pro chip, 18GB RAM, 512GB SSD',
    specs: {
      processor: 'Apple M3 Pro',
      ram: '18GB',
      storage: '512GB SSD',
      display: '14-inch Retina'
    }
  },
  {
    id: 'model-002',
    modelId: 'model-002',
    brand: 'Apple',
    modelName: 'MacBook Air 13"',
    category: 'Laptop',
    description: '13.6-inch Liquid Retina display, M2 chip, 8GB RAM, 256GB SSD',
    specs: {
      processor: 'Apple M2',
      ram: '8GB',
      storage: '256GB SSD',
      display: '13.6-inch Liquid Retina'
    }
  },
  {
    id: 'model-003',
    modelId: 'model-003',
    brand: 'Dell',
    modelName: 'XPS 15',
    category: 'Laptop',
    description: '15.6-inch OLED display, Intel i7, 16GB RAM, 512GB SSD',
    specs: {
      processor: 'Intel Core i7-13700H',
      ram: '16GB',
      storage: '512GB SSD',
      display: '15.6-inch OLED'
    }
  },
  {
    id: 'model-004',
    modelId: 'model-004',
    brand: 'Lenovo',
    modelName: 'ThinkPad X1 Carbon',
    category: 'Laptop',
    description: '14-inch display, Intel i7, 16GB RAM, 512GB SSD',
    specs: {
      processor: 'Intel Core i7-1365U',
      ram: '16GB',
      storage: '512GB SSD',
      display: '14-inch WUXGA'
    }
  },
  {
    id: 'model-005',
    modelId: 'model-005',
    brand: 'Apple',
    modelName: 'iPad Pro 12.9"',
    category: 'Tablet',
    description: '12.9-inch Liquid Retina XDR, M2 chip, 256GB, WiFi + Cellular',
    specs: {
      processor: 'Apple M2',
      storage: '256GB',
      display: '12.9-inch Liquid Retina XDR',
      connectivity: 'WiFi + Cellular'
    }
  },
  {
    id: 'model-006',
    modelId: 'model-006',
    brand: 'Samsung',
    modelName: 'Galaxy Tab S9+',
    category: 'Tablet',
    description: '12.4-inch AMOLED, Snapdragon 8 Gen 2, 256GB',
    specs: {
      processor: 'Snapdragon 8 Gen 2',
      storage: '256GB',
      display: '12.4-inch AMOLED'
    }
  },
  {
    id: 'model-007',
    modelId: 'model-007',
    brand: 'Microsoft',
    modelName: 'Surface Pro 9',
    category: 'Tablet',
    description: '13-inch PixelSense display, Intel i5, 8GB RAM, 256GB SSD',
    specs: {
      processor: 'Intel Core i5-1235U',
      ram: '8GB',
      storage: '256GB SSD',
      display: '13-inch PixelSense'
    }
  },
  {
    id: 'model-008',
    modelId: 'model-008',
    brand: 'Sony',
    modelName: 'A7 IV',
    category: 'Camera',
    description: 'Full-frame mirrorless, 33MP, 4K 60p video',
    specs: {
      sensor: 'Full-frame 33MP',
      video: '4K 60p',
      type: 'Mirrorless'
    }
  },
  {
    id: 'model-009',
    modelId: 'model-009',
    brand: 'Canon',
    modelName: 'EOS R6 Mark II',
    category: 'Camera',
    description: 'Full-frame mirrorless, 24.2MP, 4K 60p video',
    specs: {
      sensor: 'Full-frame 24.2MP',
      video: '4K 60p',
      type: 'Mirrorless'
    }
  },
  {
    id: 'model-010',
    modelId: 'model-010',
    brand: 'Wacom',
    modelName: 'Cintiq Pro 16',
    category: 'Graphics Tablet',
    description: '15.6-inch 4K display, pen included',
    specs: {
      display: '15.6-inch 4K',
      input: 'Wacom Pro Pen 2',
      pressure: '8192 levels'
    }
  }
];

async function createDeviceInstances(modelId, brand, modelName, count) {
  const instances = [];
  for (let i = 0; i < count; i++) {
    instances.push({
      id: `${modelId}-instance-${i + 1}`,
      deviceId: `${modelId}-instance-${i + 1}`,
      modelId: modelId,
      brand: brand,
      modelName: modelName,
      status: 'available',
      serialNumber: `SN${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      acquiredDate: new Date('2024-01-15').toISOString(),
      condition: 'excellent'
    });
  }
  return instances;
}

async function seedData() {
  console.log('🌱 Seeding Cosmos DB with initial data...\n');

  const endpoint = process.env.COSMOS_ENDPOINT;
  const key = process.env.COSMOS_KEY;
  const databaseName = process.env.COSMOS_DATABASE_NAME || 'LoanSystem';

  if (!endpoint || !key) {
    console.error('❌ ERROR: Missing Cosmos DB credentials in .env file');
    process.exit(1);
  }

  try {
    const client = new CosmosClient({ endpoint, key });
    const database = client.database(databaseName);

    // Create containers if they don't exist
    console.log('📦 Creating containers...');
    
    await database.containers.createIfNotExists({
      id: 'DeviceModels',
      partitionKey: { paths: ['/modelId'] }
    });
    console.log('✓ DeviceModels container ready');

    await database.containers.createIfNotExists({
      id: 'DeviceInstances',
      partitionKey: { paths: ['/modelId'] }
    });
    console.log('✓ DeviceInstances container ready');

    await database.containers.createIfNotExists({
      id: 'Loans',
      partitionKey: { paths: ['/loanId'] }
    });
    console.log('✓ Loans container ready');

    await database.containers.createIfNotExists({
      id: 'Waitlist',
      partitionKey: { paths: ['/modelId'] }
    });
    console.log('✓ Waitlist container ready\n');

    // Seed device models
    console.log('📱 Seeding device models...');
    const modelsContainer = database.container('DeviceModels');
    
    for (const model of DEVICE_MODELS) {
      try {
        await modelsContainer.items.create(model);
        console.log(`✓ Added: ${model.brand} ${model.modelName}`);
      } catch (error) {
        if (error.code === 409) {
          console.log(`⚠ Skipped (exists): ${model.brand} ${model.modelName}`);
        } else {
          throw error;
        }
      }
    }

    // Seed device instances (2-3 per model)
    console.log('\n🔧 Seeding device instances...');
    const instancesContainer = database.container('DeviceInstances');
    
    const instanceCounts = [5, 8, 4, 3, 6, 4, 3, 2, 2, 3]; // instances per model
    
    for (let i = 0; i < DEVICE_MODELS.length; i++) {
      const model = DEVICE_MODELS[i];
      const instances = await createDeviceInstances(
        model.modelId,
        model.brand,
        model.modelName,
        instanceCounts[i]
      );

      for (const instance of instances) {
        try {
          await instancesContainer.items.create(instance);
        } catch (error) {
          if (error.code !== 409) throw error;
        }
      }
      console.log(`✓ Added ${instanceCounts[i]} instances for ${model.brand} ${model.modelName}`);
    }

    console.log('\n✅ SUCCESS: Data seeding completed!\n');
    console.log('Summary:');
    console.log(`  • ${DEVICE_MODELS.length} device models`);
    console.log(`  • ${instanceCounts.reduce((a, b) => a + b, 0)} device instances`);
    console.log('  • 0 active loans (empty)');
    console.log('  • 0 waitlist entries (empty)\n');

  } catch (error) {
    console.error('\n❌ ERROR during seeding:', error.message);
    process.exit(1);
  }
}

seedData();
