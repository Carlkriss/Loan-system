/**
 * Loan Service - Business logic for loan operations
 */
const { getContainer } = require('../config/cosmosClient');
const { v4: uuidv4 } = require('uuid');

/**
 * Calculate due date (2 days from now)
 * @returns {string} ISO date string
 */
function calculateDueDate() {
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 2);
  return dueDate.toISOString();
}

/**
 * Reserve a device for a user
 * @param {string} modelId - Device model ID
 * @param {string} userId - User ID
 * @param {string} userEmail - User email
 * @param {number} maxRetries - Maximum retry attempts for concurrency conflicts
 * @returns {Promise<Object>} Reservation details
 */
async function reserveDevice(modelId, userId, userEmail, maxRetries = 1) {
  const instancesContainer = getContainer('DeviceInstances');
  const loansContainer = getContainer('Loans');

  let attempt = 0;
  let lastError = null;

  while (attempt <= maxRetries) {
    try {
      // Find an available device instance
      const querySpec = {
        query: 'SELECT * FROM c WHERE c.modelId = @modelId AND c.status = @status',
        parameters: [
          { name: '@modelId', value: modelId },
          { name: '@status', value: 'available' }
        ]
      };

      const { resources: availableInstances } = await instancesContainer.items
        .query(querySpec)
        .fetchAll();

      if (availableInstances.length === 0) {
        throw new Error('No devices available for this model');
      }

      // Get the first available instance
      const instance = availableInstances[0];

      // Update device status to 'reserved' with ETag for concurrency protection
      const updatedInstance = {
        ...instance,
        status: 'reserved',
        lastModified: new Date().toISOString()
      };

      // Use ETag-based optimistic concurrency control
      const { resource: updated } = await instancesContainer
        .item(instance.id, instance.modelId)
        .replace(updatedInstance, {
          accessCondition: { type: 'IfMatch', condition: instance._etag }
        });

      // Create loan record
      const loanId = uuidv4();
      const loan = {
        id: loanId,
        loanId: loanId,
        userId: userId,
        userEmail: userEmail,
        deviceId: instance.deviceId,
        modelId: modelId,
        brand: instance.brand,
        modelName: instance.modelName,
        status: 'reserved',
        reservedAt: new Date().toISOString(),
        dueAt: calculateDueDate(),
        collectedAt: null,
        returnedAt: null
      };

      await loansContainer.items.create(loan);

      return {
        success: true,
        loan: loan,
        device: {
          deviceId: instance.deviceId,
          brand: instance.brand,
          modelName: instance.modelName,
          serialNumber: instance.serialNumber
        }
      };

    } catch (error) {
      // Handle concurrency conflict (412 Precondition Failed)
      if (error.code === 412) {
        lastError = error;
        attempt++;
        
        if (attempt <= maxRetries) {
          // Brief delay before retry
          await new Promise(resolve => setTimeout(resolve, 100));
          continue;
        }
      }
      
      // Other errors - throw immediately
      throw error;
    }
  }

  // If we exhausted retries
  throw new Error('Device reservation failed due to concurrent updates. Please try again.');
}

/**
 * Collect a reserved device (staff action)
 * @param {string} loanId - Loan ID
 * @param {string} staffId - Staff member ID
 * @returns {Promise<Object>} Updated loan
 */
async function collectDevice(loanId, staffId) {
  const loansContainer = getContainer('Loans');
  const instancesContainer = getContainer('DeviceInstances');

  // Get the loan
  const { resource: loan } = await loansContainer.item(loanId, loanId).read();

  if (!loan) {
    throw new Error('Loan not found');
  }

  if (loan.status !== 'reserved') {
    throw new Error(`Cannot collect device. Current status: ${loan.status}`);
  }

  // Update loan record
  const updatedLoan = {
    ...loan,
    status: 'collected',
    collectedAt: new Date().toISOString(),
    collectedBy: staffId
  };

  await loansContainer.item(loanId, loanId).replace(updatedLoan);

  // Update device instance status
  const { resource: instance } = await instancesContainer
    .item(loan.deviceId, loan.modelId)
    .read();

  if (instance) {
    const updatedInstance = {
      ...instance,
      status: 'loaned',
      lastModified: new Date().toISOString()
    };

    await instancesContainer
      .item(instance.id, instance.modelId)
      .replace(updatedInstance);
  }

  return {
    success: true,
    loan: updatedLoan
  };
}

/**
 * Return a collected device (staff action)
 * @param {string} loanId - Loan ID
 * @param {string} staffId - Staff member ID
 * @returns {Promise<Object>} Updated loan
 */
async function returnDevice(loanId, staffId) {
  const loansContainer = getContainer('Loans');
  const instancesContainer = getContainer('DeviceInstances');

  // Get the loan
  const { resource: loan } = await loansContainer.item(loanId, loanId).read();

  if (!loan) {
    throw new Error('Loan not found');
  }

  if (loan.status !== 'collected') {
    throw new Error(`Cannot return device. Current status: ${loan.status}`);
  }

  // Update loan record
  const updatedLoan = {
    ...loan,
    status: 'returned',
    returnedAt: new Date().toISOString(),
    returnedBy: staffId
  };

  await loansContainer.item(loanId, loanId).replace(updatedLoan);

  // Update device instance status back to available
  const { resource: instance } = await instancesContainer
    .item(loan.deviceId, loan.modelId)
    .read();

  if (instance) {
    const updatedInstance = {
      ...instance,
      status: 'available',
      lastModified: new Date().toISOString()
    };

    await instancesContainer
      .item(instance.id, instance.modelId)
      .replace(updatedInstance);
  }

  return {
    success: true,
    loan: updatedLoan
  };
}

/**
 * Get all loans (for staff dashboard)
 * @returns {Promise<Array>} List of loans
 */
async function getAllLoans() {
  const container = getContainer('Loans');
  
  const { resources: loans } = await container.items
    .query('SELECT * FROM c')
    .fetchAll();

  return loans;
}

/**
 * Get loans for a specific user
 * @param {string} userId - User ID
 * @returns {Promise<Array>} User's loans
 */
async function getUserLoans(userId) {
  const container = getContainer('Loans');
  
  const querySpec = {
    query: 'SELECT * FROM c WHERE c.userId = @userId',
    parameters: [
      { name: '@userId', value: userId }
    ]
  };

  const { resources: loans } = await container.items
    .query(querySpec)
    .fetchAll();

  return loans;
}

module.exports = {
  reserveDevice,
  collectDevice,
  returnDevice,
  getAllLoans,
  getUserLoans,
  calculateDueDate
};
