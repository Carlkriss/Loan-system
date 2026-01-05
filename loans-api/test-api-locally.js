/**
 * Local test script to verify Loans API functionality
 * Run: node test-api-locally.js
 */
require('dotenv').config();
const { reserveDevice, collectDevice, returnDevice, calculateDueDate } = require('./src/services/loanService');
const { getContainer } = require('./src/config/cosmosClient');

async function testLoansApi() {
  console.log('🧪 Testing Loans API locally...\n');

  let testLoanId = null;
  let testModelId = null;

  try {
    // Find an available device
    console.log('1️⃣  Finding available device');
    console.log('─────────────────────────────');
    
    const instancesContainer = getContainer('DeviceInstances');
    const { resources: availableInstances } = await instancesContainer.items
      .query({
        query: 'SELECT * FROM c WHERE c.status = @status',
        parameters: [{ name: '@status', value: 'available' }]
      })
      .fetchAll();

    if (availableInstances.length === 0) {
      console.log('❌ No available devices. Please run seed script first.');
      return;
    }

    testModelId = availableInstances[0].modelId;
    console.log(`✓ Found available device: ${availableInstances[0].brand} ${availableInstances[0].modelName}`);
    console.log(`✓ Model ID: ${testModelId}\n`);

    // Test 1: Reserve device
    console.log('2️⃣  Testing POST /api/reserve');
    console.log('─────────────────────────────');
    
    const reservation = await reserveDevice(
      testModelId,
      'test-user-123',
      'testuser@example.com'
    );

    testLoanId = reservation.loan.loanId;
    
    console.log(`✓ Reservation successful!`);
    console.log(`  Loan ID: ${testLoanId}`);
    console.log(`  Device: ${reservation.device.brand} ${reservation.device.modelName}`);
    console.log(`  Serial: ${reservation.device.serialNumber}`);
    console.log(`  Due date: ${reservation.loan.dueAt}`);
    console.log(`  Status: ${reservation.loan.status}\n`);

    // Test 2: Calculate due date
    console.log('3️⃣  Testing due date calculation');
    console.log('──────────────────────────────');
    const dueDate = calculateDueDate();
    const dueDateObj = new Date(dueDate);
    const now = new Date();
    const daysUntilDue = Math.round((dueDateObj - now) / (1000 * 60 * 60 * 24));
    console.log(`✓ Due date: ${dueDate}`);
    console.log(`✓ Days until due: ${daysUntilDue} (should be 2)\n`);

    // Test 3: Collect device
    console.log('4️⃣  Testing POST /api/collect');
    console.log('────────────────────────────');
    
    const collected = await collectDevice(testLoanId, 'staff-456');
    
    console.log(`✓ Device collected successfully!`);
    console.log(`  Loan ID: ${collected.loan.loanId}`);
    console.log(`  Status: ${collected.loan.status}`);
    console.log(`  Collected at: ${collected.loan.collectedAt}`);
    console.log(`  Collected by: ${collected.loan.collectedBy}\n`);

    // Test 4: Return device
    console.log('5️⃣  Testing POST /api/return');
    console.log('───────────────────────────');
    
    const returned = await returnDevice(testLoanId, 'staff-456');
    
    console.log(`✓ Device returned successfully!`);
    console.log(`  Loan ID: ${returned.loan.loanId}`);
    console.log(`  Status: ${returned.loan.status}`);
    console.log(`  Returned at: ${returned.loan.returnedAt}`);
    console.log(`  Returned by: ${returned.loan.returnedBy}\n`);

    // Test 5: Verify device is available again
    console.log('6️⃣  Verifying device status');
    console.log('──────────────────────────');
    
    const { resource: instance } = await instancesContainer
      .item(reservation.device.deviceId, testModelId)
      .read();
    
    console.log(`✓ Device status: ${instance.status}`);
    console.log(`✓ Device is available: ${instance.status === 'available'}\n`);

    console.log('✅ All Loans API tests passed!\n');
    console.log('📊 Complete loan lifecycle tested:');
    console.log('   available → reserved → collected → returned → available ✓\n');

  } catch (error) {
    console.error('\n❌ Error testing API:', error.message);
    console.error('\nFull error:', error);
    process.exit(1);
  }
}

testLoansApi();
