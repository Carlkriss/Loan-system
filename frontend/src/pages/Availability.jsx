import { useState, useEffect } from 'react'
import { useApi } from '../hooks/useApi'
import { useRole } from '../hooks/useRole'
import DeviceCard from '../components/DeviceCard'
import './Availability.css'

function Availability() {
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [filter, setFilter] = useState('')

  const { getModelsAvailability, reserveDevice, subscribeToWaitlist } = useApi()
  const { isStudent } = useRole()

  useEffect(() => {
    loadAvailability()
  }, [])

  const loadAvailability = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getModelsAvailability()
      setDevices(data)
    } catch (err) {
      setError(err.message || 'Failed to load availability')
    } finally {
      setLoading(false)
    }
  }

  const handleReserve = async (modelId) => {
    if (!isStudent()) {
      setError('Only students can make reservations')
      return
    }

    try {
      setProcessingId(modelId)
      setError(null)
      setSuccessMessage('')
      
      const result = await reserveDevice(modelId)
      
      setSuccessMessage(
        `Device reserved successfully! Due date: ${new Date(result.dueAt).toLocaleString()}`
      )
      
      // Refresh availability
      await loadAvailability()
    } catch (err) {
      setError(err.message)
    } finally {
      setProcessingId(null)
    }
  }

  const handleSubscribe = async (modelId) => {
    if (!isStudent()) {
      setError('Only students can subscribe to notifications')
      return
    }

    try {
      setProcessingId(modelId)
      setError(null)
      setSuccessMessage('')
      
      await subscribeToWaitlist(modelId)
      
      setSuccessMessage('You will be notified when this device becomes available')
    } catch (err) {
      setError(err.message)
    } finally {
      setProcessingId(null)
    }
  }

  const filteredDevices = devices.filter(device =>
    device.brand?.toLowerCase().includes(filter.toLowerCase()) ||
    device.modelName?.toLowerCase().includes(filter.toLowerCase()) ||
    device.category?.toLowerCase().includes(filter.toLowerCase())
  )

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="page availability-page">
      <h1 className="page-title">Device Availability</h1>
      
      {successMessage && (
        <div className="alert alert-success">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      <div className="availability-header">
        <input
          type="text"
          className="form-input search-input"
          placeholder="Search devices..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <button className="btn btn-secondary" onClick={loadAvailability}>
          Refresh
        </button>
      </div>

      {!isStudent() && (
        <div className="alert alert-info">
          You are logged in as staff. Only students can make reservations.
        </div>
      )}

      {filteredDevices.length === 0 ? (
        <div className="empty-state">
          <h3>No devices found</h3>
          <p>Try a different search term</p>
        </div>
      ) : (
        <div className="card-grid">
          {filteredDevices.map(device => (
            <DeviceCard
              key={device.modelId}
              device={device}
              showAvailability={true}
              onReserve={handleReserve}
              onSubscribe={handleSubscribe}
              isReserving={processingId === device.modelId}
              isSubscribing={processingId === device.modelId}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default Availability
