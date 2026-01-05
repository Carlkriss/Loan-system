// Mock data for development when backend is not available

export const mockDeviceModels = [
  {
    modelId: 'model-001',
    brand: 'Apple',
    modelName: 'MacBook Pro 14"',
    category: 'Laptop',
    description: '14-inch Retina display, M3 Pro chip, 18GB RAM, 512GB SSD',
    availableCount: 3,
    totalCount: 5
  },
  {
    modelId: 'model-002',
    brand: 'Apple',
    modelName: 'MacBook Air 13"',
    category: 'Laptop',
    description: '13.6-inch Liquid Retina display, M2 chip, 8GB RAM, 256GB SSD',
    availableCount: 5,
    totalCount: 8
  },
  {
    modelId: 'model-003',
    brand: 'Dell',
    modelName: 'XPS 15',
    category: 'Laptop',
    description: '15.6-inch OLED display, Intel i7, 16GB RAM, 512GB SSD',
    availableCount: 2,
    totalCount: 4
  },
  {
    modelId: 'model-004',
    brand: 'Lenovo',
    modelName: 'ThinkPad X1 Carbon',
    category: 'Laptop',
    description: '14-inch display, Intel i7, 16GB RAM, 512GB SSD',
    availableCount: 0,
    totalCount: 3
  },
  {
    modelId: 'model-005',
    brand: 'Apple',
    modelName: 'iPad Pro 12.9"',
    category: 'Tablet',
    description: '12.9-inch Liquid Retina XDR, M2 chip, 256GB, WiFi + Cellular',
    availableCount: 4,
    totalCount: 6
  },
  {
    modelId: 'model-006',
    brand: 'Samsung',
    modelName: 'Galaxy Tab S9+',
    category: 'Tablet',
    description: '12.4-inch AMOLED, Snapdragon 8 Gen 2, 256GB',
    availableCount: 2,
    totalCount: 4
  },
  {
    modelId: 'model-007',
    brand: 'Microsoft',
    modelName: 'Surface Pro 9',
    category: 'Tablet',
    description: '13-inch PixelSense display, Intel i5, 8GB RAM, 256GB SSD',
    availableCount: 1,
    totalCount: 3
  },
  {
    modelId: 'model-008',
    brand: 'Sony',
    modelName: 'A7 IV',
    category: 'Camera',
    description: 'Full-frame mirrorless, 33MP, 4K 60p video',
    availableCount: 1,
    totalCount: 2
  },
  {
    modelId: 'model-009',
    brand: 'Canon',
    modelName: 'EOS R6 Mark II',
    category: 'Camera',
    description: 'Full-frame mirrorless, 24.2MP, 4K 60p video',
    availableCount: 0,
    totalCount: 2
  },
  {
    modelId: 'model-010',
    brand: 'Wacom',
    modelName: 'Cintiq Pro 16',
    category: 'Graphics Tablet',
    description: '15.6-inch 4K display, pen included',
    availableCount: 2,
    totalCount: 3
  }
]

export const mockLoans = [
  {
    loanId: 'loan-001',
    modelId: 'model-001',
    deviceId: 'device-001-a',
    brand: 'Apple',
    modelName: 'MacBook Pro 14"',
    userEmail: 'student1@university.edu',
    reservedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    collectedAt: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(),
    dueAt: new Date(Date.now() + 0.5 * 24 * 60 * 60 * 1000).toISOString(),
    returnedAt: null,
    status: 'collected'
  },
  {
    loanId: 'loan-002',
    modelId: 'model-005',
    deviceId: 'device-005-b',
    brand: 'Apple',
    modelName: 'iPad Pro 12.9"',
    userEmail: 'student2@university.edu',
    reservedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    collectedAt: null,
    dueAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    returnedAt: null,
    status: 'reserved'
  },
  {
    loanId: 'loan-003',
    modelId: 'model-003',
    deviceId: 'device-003-a',
    brand: 'Dell',
    modelName: 'XPS 15',
    userEmail: 'student3@university.edu',
    reservedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    collectedAt: new Date(Date.now() - 3.5 * 24 * 60 * 60 * 1000).toISOString(),
    dueAt: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(),
    returnedAt: null,
    status: 'collected' // This one is overdue
  },
  {
    loanId: 'loan-004',
    modelId: 'model-008',
    deviceId: 'device-008-a',
    brand: 'Sony',
    modelName: 'A7 IV',
    userEmail: 'student1@university.edu',
    reservedAt: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
    collectedAt: null,
    dueAt: new Date(Date.now() + 1.5 * 24 * 60 * 60 * 1000).toISOString(),
    returnedAt: null,
    status: 'reserved'
  }
]

export const mockMyReservations = [
  {
    loanId: 'loan-user-001',
    modelId: 'model-002',
    deviceId: 'device-002-c',
    brand: 'Apple',
    modelName: 'MacBook Air 13"',
    reservedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    collectedAt: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
    dueAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    returnedAt: null,
    status: 'collected'
  },
  {
    loanId: 'loan-user-002',
    modelId: 'model-006',
    deviceId: null,
    brand: 'Samsung',
    modelName: 'Galaxy Tab S9+',
    reservedAt: new Date(Date.now() - 0.25 * 24 * 60 * 60 * 1000).toISOString(),
    collectedAt: null,
    dueAt: new Date(Date.now() + 1.75 * 24 * 60 * 60 * 1000).toISOString(),
    returnedAt: null,
    status: 'reserved'
  },
  {
    loanId: 'loan-user-003',
    modelId: 'model-001',
    deviceId: 'device-001-b',
    brand: 'Apple',
    modelName: 'MacBook Pro 14"',
    reservedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    collectedAt: new Date(Date.now() - 9.5 * 24 * 60 * 60 * 1000).toISOString(),
    dueAt: new Date(Date.now() - 7.5 * 24 * 60 * 60 * 1000).toISOString(),
    returnedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'returned'
  }
]

// Helper function to generate a unique ID
export const generateId = () => {
  return 'id-' + Math.random().toString(36).substr(2, 9)
}

// Helper to add 2 days to current date
export const getDueDate = () => {
  const date = new Date()
  date.setDate(date.getDate() + 2)
  return date.toISOString()
}
