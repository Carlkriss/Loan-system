import { useAuth0 } from '@auth0/auth0-react'
import { 
  mockDeviceModels, 
  mockLoans, 
  mockMyReservations,
  generateId,
  getDueDate 
} from '../data/mockData'

const DEVICES_API_URL = import.meta.env.VITE_DEVICES_API_URL || ''
const LOANS_API_URL = import.meta.env.VITE_LOANS_API_URL || ''

// Check if we should use mock data
const USE_MOCK = !DEVICES_API_URL || DEVICES_API_URL.includes('localhost')

export const useApi = () => {
  const { getAccessTokenSilently, isAuthenticated } = useAuth0()

  const getAuthHeaders = async () => {
    // Check if in dev mode without Auth0
    if (!window.__AUTH0_CONFIGURED__ || !isAuthenticated) {
      return {
        'Content-Type': 'application/json'
      }
    }

    try {
      const token = await getAccessTokenSilently()
      return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    } catch (error) {
      console.error('Error getting token:', error)
      return {
        'Content-Type': 'application/json'
      }
    }
  }

  // ============ Devices API ============

  // Public - no auth required
  const getModels = async () => {
    // Try API first, fall back to mock
    try {
      const response = await fetch(`${DEVICES_API_URL}/api/models`)
      if (response.ok) {
        return response.json()
      }
    } catch (error) {
      console.log('API unavailable, using mock data')
    }
    
    // Return mock data
    return mockDeviceModels.map(({ availableCount, totalCount, ...model }) => model)
  }

  // Requires auth
  const getModelsAvailability = async () => {
    try {
      const headers = await getAuthHeaders()
      const response = await fetch(`${DEVICES_API_URL}/api/models/availability`, {
        headers
      })
      if (response.ok) {
        return response.json()
      }
    } catch (error) {
      console.log('API unavailable, using mock data')
    }
    
    // Return mock data with availability
    return [...mockDeviceModels]
  }

  // ============ Loans API ============

  // Student: Reserve a device
  const reserveDevice = async (modelId) => {
    try {
      const headers = await getAuthHeaders()
      const response = await fetch(`${LOANS_API_URL}/api/reserve`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ modelId })
      })
      
      if (response.status === 401) {
        throw new Error('Unauthorized - please log in')
      }
      if (response.status === 403) {
        throw new Error('Forbidden - you do not have permission to reserve devices')
      }
      if (response.status === 409) {
        throw new Error('Device no longer available - please try another')
      }
      if (response.ok) {
        return response.json()
      }
    } catch (error) {
      if (error.message.includes('Unauthorized') || error.message.includes('Forbidden')) {
        throw error
      }
      console.log('API unavailable, using mock response')
    }
    
    // Mock response
    const device = mockDeviceModels.find(d => d.modelId === modelId)
    if (!device || device.availableCount === 0) {
      throw new Error('Device not available')
    }
    
    // Simulate reservation
    device.availableCount--
    
    return {
      loanId: generateId(),
      modelId,
      brand: device.brand,
      modelName: device.modelName,
      reservedAt: new Date().toISOString(),
      dueAt: getDueDate(),
      status: 'reserved'
    }
  }

  // Student: Subscribe to waitlist
  const subscribeToWaitlist = async (modelId) => {
    try {
      const headers = await getAuthHeaders()
      const response = await fetch(`${LOANS_API_URL}/api/subscribe`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ modelId })
      })
      
      if (response.status === 401) {
        throw new Error('Unauthorized - please log in')
      }
      if (response.status === 403) {
        throw new Error('Forbidden - you do not have permission')
      }
      if (response.ok) {
        return response.json()
      }
    } catch (error) {
      if (error.message.includes('Unauthorized') || error.message.includes('Forbidden')) {
        throw error
      }
      console.log('API unavailable, using mock response')
    }
    
    // Mock response
    return {
      success: true,
      message: 'Added to waitlist',
      modelId
    }
  }

  // Student: Get my reservations
  const getMyReservations = async () => {
    try {
      const headers = await getAuthHeaders()
      const response = await fetch(`${LOANS_API_URL}/api/loans/my`, {
        headers
      })
      
      if (response.ok) {
        const data = await response.json()
        // Transform API response to match expected format
        return data.loans || data
      }
    } catch (error) {
      console.log('API unavailable, using mock data')
    }
    
    // Return mock data
    return [...mockMyReservations]
  }

  // Staff: Get all active loans
  const getActiveLoans = async () => {
    try {
      const headers = await getAuthHeaders()
      const response = await fetch(`${LOANS_API_URL}/api/loans`, {
        headers
      })
      
      if (response.status === 403) {
        throw new Error('Forbidden - staff access required')
      }
      if (response.ok) {
        const data = await response.json()
        // Transform API response to match expected format
        return data.loans || data
      }
    } catch (error) {
      if (error.message.includes('Forbidden')) {
        throw error
      }
      console.log('API unavailable, using mock data')
    }
    
    // Return mock data
    return mockLoans.filter(l => l.status !== 'returned')
  }

  // Staff: Collect a device
  const collectDevice = async (loanId) => {
    try {
      const headers = await getAuthHeaders()
      const response = await fetch(`${LOANS_API_URL}/api/collect`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ loanId })
      })
      
      if (response.status === 401) {
        throw new Error('Unauthorized - please log in')
      }
      if (response.status === 403) {
        throw new Error('Forbidden - staff access required')
      }
      if (response.ok) {
        return response.json()
      }
    } catch (error) {
      if (error.message.includes('Unauthorized') || error.message.includes('Forbidden')) {
        throw error
      }
      console.log('API unavailable, using mock response')
    }
    
    // Mock response - update the loan in mock data
    const loan = mockLoans.find(l => l.loanId === loanId)
    if (loan) {
      loan.status = 'collected'
      loan.collectedAt = new Date().toISOString()
    }
    
    return {
      success: true,
      loanId,
      collectedAt: new Date().toISOString()
    }
  }

  // Staff: Return a device
  const returnDevice = async (loanId) => {
    try {
      const headers = await getAuthHeaders()
      const response = await fetch(`${LOANS_API_URL}/api/return`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ loanId })
      })
      
      if (response.status === 401) {
        throw new Error('Unauthorized - please log in')
      }
      if (response.status === 403) {
        throw new Error('Forbidden - staff access required')
      }
      if (response.ok) {
        return response.json()
      }
    } catch (error) {
      if (error.message.includes('Unauthorized') || error.message.includes('Forbidden')) {
        throw error
      }
      console.log('API unavailable, using mock response')
    }
    
    // Mock response - update the loan in mock data
    const loanIndex = mockLoans.findIndex(l => l.loanId === loanId)
    if (loanIndex !== -1) {
      mockLoans[loanIndex].status = 'returned'
      mockLoans[loanIndex].returnedAt = new Date().toISOString()
    }
    
    return {
      success: true,
      loanId,
      returnedAt: new Date().toISOString()
    }
  }

  // Health check
  const checkHealth = async (apiUrl) => {
    try {
      const response = await fetch(`${apiUrl}/health`)
      return response.ok
    } catch {
      return false
    }
  }

  return {
    getModels,
    getModelsAvailability,
    reserveDevice,
    subscribeToWaitlist,
    getMyReservations,
    getActiveLoans,
    collectDevice,
    returnDevice,
    checkHealth
  }
}

export default useApi
