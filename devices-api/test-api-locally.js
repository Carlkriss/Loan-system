/**
 * Local test script to verify API functionality without Azure Functions runtime
 * Run: node test-api-locally.js
 */
require('dotenv').config();
const { getAllModels, getModelsWithAvailability } = require('./src/services/deviceService');

async function testApis() {
  console.log('🧪 Testing Devices API locally...\n');

  try {
    // Test 1: GET /api/models
    console.log('1️⃣ Testing GET /api/models');
    console.log('─────────────────────────────');
    const models = await getAllModels();
    console.log(`✓ Success! Found ${models.length} device models`);
    console.log(`✓ First model: ${models[0].brand} ${models[0].modelName}\n`);

    // Test 2: GET /api/models/availability
    console.log('2️⃣ Testing GET /api/models/availability');
    console.log('─────────────────────────────────────');
    const availability = await getModelsWithAvailability();
    console.log(`✓ Success! Found ${availability.length} models with availability`);
    
    // Show first 3 with availability info
    console.log('\nAvailability Summary:');
    availability.slice(0, 3).forEach(model => {
      console.log(`  • ${model.brand} ${model.modelName}: ${model.availability.available}/${model.availability.total} available`);
    });

    // Statistics
    console.log('\n📊 Statistics:');
    const totalDevices = availability.reduce((sum, m) => sum + m.availability.total, 0);
    const availableDevices = availability.reduce((sum, m) => sum + m.availability.available, 0);
    console.log(`  • Total devices: ${totalDevices}`);
    console.log(`  • Available devices: ${availableDevices}`);
    console.log(`  • Loaned/Reserved: ${totalDevices - availableDevices}`);

    console.log('\n✅ All API tests passed!\n');

  } catch (error) {
    console.error('\n❌ Error testing APIs:', error.message);
    process.exit(1);
  }
}

testApis();
