/**
 * Integration Tests
 * Tests the full reservation flow with mocked Cosmos DB
 */

// Mock Cosmos DB
const mockInstances = [];
const mockLoans = [];
const mockModels = [
  { id: 'model-001', modelId: 'model-001', brand: 'Apple', modelName: 'MacBook Pro 14"' }
];

// Reset mocks before each test
beforeEach(() => {
  mockInstances.length = 0;
  mockLoans.length = 0;
  
  // Add test device
  mockInstances.push({
    id: 'device-001',
    deviceId: 'device-001',
    modelId: 'model-001',
    brand: 'Apple',
    modelName: 'MacBook Pro 14"',
    serialNumber: 'SN001',
    status: 'available',
    _etag: '"etag-001"'
  });
});

jest.mock('../config/cosmosClient', () => ({
  getContainer: jest.fn((containerName) => {
    if (containerName === 'DeviceInstances') {
      return {
        items: {
          query: () => ({
            fetchAll: async () => ({
              resources: mockInstances.filter(i => i.status === 'available')
            })
          }),
          create: async (item) => {
            mockInstances.push(item);
            return { resource: item };
          }
        },
        item: (id, partitionKey) => ({
          read: async () => {
            const instance = mockInstances.find(i => i.id === id || i.deviceId === id);
            return { resource: instance };
          },
          replace: async (item, options) => {
            const index = mockInstances.findIndex(i => i.id === item.id);
            if (index >= 0) {
              // Check ETag if provided
              if (options?.accessCondition) {
                const currentEtag = mockInstances[index]._etag;
                if (currentEtag !== options.accessCondition.condition) {
                  const error = new Error('Precondition Failed');
                  error.code = 412;
                  throw error;
                }
              }
              mockInstances[index] = { ...item, _etag: '"etag-new"' };
              return { resource: mockInstances[index] };
            }
            throw new Error('Not found');
          }
        })
      };
    } else if (containerName === 'Loans') {
      return {
        items: {
          query: () => ({
            fetchAll: async () => ({ resources: mockLoans })
          }),
          create: async (item) => {
            mockLoans.push(item);
            return { resource: item };
          }
        },
        item: (id, partitionKey) => ({
          read: async () => {
            const loan = mockLoans.find(l => l.loanId === id);
            return { resource: loan };
          },
          replace: async (item) => {
            const index = mockLoans.findIndex(l => l.loanId === item.loanId);
            if (index >= 0) {
              mockLoans[index] = item;
              return { resource: item };
            }
            throw new Error('Not found');
          }
        })
      };
    } else if (containerName === 'DeviceModels') {
      return {
        items: {
          query: () => ({
            fetchAll: async () => ({ resources: mockModels })
          })
        }
      };
    }
  }),
  checkConnection: async () => ({ healthy: true })
}));

// Import services after mocking
const { reserveDevice, collectDevice, returnDevice } = require('../services/loanService');

describe('Integration: Full Reservation Flow', () => {
  test('complete flow: reserve → collect → return', async () => {
    // Step 1: Reserve device
    const reserveResult = await reserveDevice('model-001', 'user-123', 'user@test.com');
    
    expect(reserveResult.success).toBe(true);
    expect(reserveResult.loan).toBeDefined();
    expect(reserveResult.loan.status).toBe('reserved');
    expect(reserveResult.device.deviceId).toBe('device-001');
    
    // Verify device status changed
    const deviceAfterReserve = mockInstances.find(i => i.deviceId === 'device-001');
    expect(deviceAfterReserve.status).toBe('reserved');
    
    const loanId = reserveResult.loan.loanId;
    
    // Step 2: Collect device
    const collectResult = await collectDevice(loanId, 'staff-001');
    
    expect(collectResult.success).toBe(true);
    expect(collectResult.loan.status).toBe('collected');
    expect(collectResult.loan.collectedAt).toBeDefined();
    
    // Verify device status changed to loaned
    const deviceAfterCollect = mockInstances.find(i => i.deviceId === 'device-001');
    expect(deviceAfterCollect.status).toBe('loaned');
    
    // Step 3: Return device
    const returnResult = await returnDevice(loanId, 'staff-001');
    
    expect(returnResult.success).toBe(true);
    expect(returnResult.loan.status).toBe('returned');
    expect(returnResult.loan.returnedAt).toBeDefined();
    
    // Verify device is available again
    const deviceAfterReturn = mockInstances.find(i => i.deviceId === 'device-001');
    expect(deviceAfterReturn.status).toBe('available');
  });

  test('reserve creates loan with correct due date', async () => {
    const result = await reserveDevice('model-001', 'user-456', 'user456@test.com');
    
    expect(result.loan.dueAt).toBeDefined();
    
    const dueDate = new Date(result.loan.dueAt);
    const now = new Date();
    const diffDays = Math.round((dueDate - now) / (1000 * 60 * 60 * 24));
    
    expect(diffDays).toBe(2);
  });

  test('reserve stores user email for notifications', async () => {
    const userEmail = 'student@university.edu';
    const result = await reserveDevice('model-001', 'user-789', userEmail);
    
    expect(result.loan.userEmail).toBe(userEmail);
  });

  test('collect records staff member who collected', async () => {
    const reserveResult = await reserveDevice('model-001', 'user-123', 'user@test.com');
    const staffId = 'staff-member-001';
    
    const collectResult = await collectDevice(reserveResult.loan.loanId, staffId);
    
    expect(collectResult.loan.collectedBy).toBe(staffId);
  });
});

describe('Integration: Error Handling', () => {
  test('reserving unavailable model throws error', async () => {
    // Reserve the only device
    await reserveDevice('model-001', 'user-1', 'user1@test.com');
    
    // Try to reserve again - should fail
    await expect(
      reserveDevice('model-001', 'user-2', 'user2@test.com')
    ).rejects.toThrow('No devices available');
  });

  test('collecting non-reserved loan throws error', async () => {
    const reserveResult = await reserveDevice('model-001', 'user-1', 'user1@test.com');
    await collectDevice(reserveResult.loan.loanId, 'staff-1');
    
    // Try to collect again - should fail
    await expect(
      collectDevice(reserveResult.loan.loanId, 'staff-1')
    ).rejects.toThrow('Cannot collect device');
  });

  test('returning non-collected loan throws error', async () => {
    const reserveResult = await reserveDevice('model-001', 'user-1', 'user1@test.com');
    
    // Try to return without collecting - should fail
    await expect(
      returnDevice(reserveResult.loan.loanId, 'staff-1')
    ).rejects.toThrow('Cannot return device');
  });
});

describe('Integration: Data Consistency', () => {
  test('loan record contains device information', async () => {
    const result = await reserveDevice('model-001', 'user-123', 'user@test.com');
    
    expect(result.loan.modelId).toBe('model-001');
    expect(result.loan.brand).toBe('Apple');
    expect(result.loan.modelName).toBe('MacBook Pro 14"');
  });

  test('reservation timestamps are recorded', async () => {
    const beforeReserve = new Date();
    const result = await reserveDevice('model-001', 'user-123', 'user@test.com');
    const afterReserve = new Date();
    
    const reservedAt = new Date(result.loan.reservedAt);
    
    expect(reservedAt >= beforeReserve).toBe(true);
    expect(reservedAt <= afterReserve).toBe(true);
  });
});
