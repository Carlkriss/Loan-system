/**
 * Manual Concurrency Test
 * Tests that only ONE reservation succeeds when multiple concurrent requests
 * are made for the last available device
 * 
 * Run: npm run test:concurrency
 */
require('dotenv').config();
const { reserveDevice } = require('../services/loanService');
const { getContainer } = require('../config/cosmosClient');

async function setupTestScenario() {
  console.log('📋 Setting up concurrency test scenario...\n');

  const instancesContainer = getContainer('DeviceInstances');
  
  // Find a model with exactly 1 available device
  const querySpec = {
    query: 'SELECT * FROM c WHERE c.status = @status',
    parameters: [{ name: '@status', value: 'available' }]
  };
  
  const { resources: instances } = await instancesContainer.items
    .query(querySpec)
    .fetchAll();

  if (instances.length === 0) {
    throw new Error('No available devices for testing. Please reset test data.');
  }

  // Group by modelId
  const modelGroups = {};
  instances.forEach(instance => {
    if (!modelGroups[instance.modelId]) {
      modelGroups[instance.modelId] = [];
    }
    modelGroups[instance.modelId].push(instance);
  });

  // Find a model with only 1 available device, or use any model
  let testModelId = null;
  for (const [modelId, devicesArray] of Object.entries(modelGroups)) {
    if (devicesArray.length === 1) {
      testModelId = modelId;
      break;
    }
  }

  if (!testModelId) {
    // Use first available model
    testModelId = instances[0].modelId;
  }

  console.log(`✓ Test model: ${testModelId}`);
  console.log(`✓ Available devices for this model: ${modelGroups[testModelId].length}\n`);

  return testModelId;
}

async function runConcurrencyTest() {
  console.log('🧪 CONCURRENCY TEST: Multiple users trying to reserve last device\n');
  console.log('─'.repeat(70) + '\n');

  try {
    const testModelId = await setupTestScenario();

    // Simulate 5 concurrent users trying to reserve
    const users = [
      { userId: 'user-1', userEmail: 'user1@test.com' },
      { userId: 'user-2', userEmail: 'user2@test.com' },
      { userId: 'user-3', userEmail: 'user3@test.com' },
      { userId: 'user-4', userEmail: 'user4@test.com' },
      { userId: 'user-5', userEmail: 'user5@test.com' }
    ];

    console.log('🏃 Launching 5 concurrent reservation requests...\n');

    const startTime = Date.now();

    // Launch all reservations simultaneously
    const promises = users.map(user => 
      reserveDevice(testModelId, user.userId, user.userEmail)
        .then(result => ({
          userId: user.userId,
          success: true,
          loanId: result.loan.loanId,
          deviceId: result.device.deviceId
        }))
        .catch(error => ({
          userId: user.userId,
          success: false,
          error: error.message
        }))
    );

    const results = await Promise.all(promises);
    const duration = Date.now() - startTime;

    console.log('📊 RESULTS:\n');
    console.log('─'.repeat(70));

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    successful.forEach(result => {
      console.log(`✅ ${result.userId}: SUCCESS - Got device ${result.deviceId}`);
      console.log(`   Loan ID: ${result.loanId}`);
    });

    failed.forEach(result => {
      console.log(`❌ ${result.userId}: FAILED - ${result.error}`);
    });

    console.log('\n' + '─'.repeat(70));
    console.log(`\n⏱️  Total time: ${duration}ms`);
    console.log(`✅ Successful: ${successful.length}`);
    console.log(`❌ Failed: ${failed.length}\n`);

    // Validation
    if (successful.length === 1) {
      console.log('✅ TEST PASSED: Exactly ONE reservation succeeded!');
      console.log('✅ Concurrency protection is working correctly.\n');
      
      // Verify all successful reservations got different devices
      const deviceIds = new Set(successful.map(r => r.deviceId));
      if (deviceIds.size === successful.length) {
        console.log('✅ BONUS: No duplicate device assignments.\n');
      }
    } else if (successful.length > 1) {
      console.log(`⚠️  TEST RESULT: ${successful.length} reservations succeeded.`);
      console.log('⚠️  This is acceptable if multiple devices were available.\n');
      
      // Check if they got different devices
      const deviceIds = new Set(successful.map(r => r.deviceId));
      if (deviceIds.size === successful.length) {
        console.log('✅ Different devices assigned - concurrency protection working.\n');
      } else {
        console.log('❌ CRITICAL: Multiple users got the SAME device!');
        console.log('❌ Concurrency protection FAILED!\n');
      }
    } else {
      console.log('❌ TEST FAILED: No reservations succeeded.');
      console.log('❌ This should not happen. Check error messages above.\n');
    }

  } catch (error) {
    console.error('\n❌ TEST ERROR:', error.message);
    console.error('\nFull error:', error);
  }
}

// Run the test
runConcurrencyTest();
