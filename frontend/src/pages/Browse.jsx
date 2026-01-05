import { useState, useEffect } from 'react'
import { useApi } from '../hooks/useApi'
import DeviceCard from '../components/DeviceCard'
import './Browse.css'

function Browse() {
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  const { getModels } = useApi()

  useEffect(() => {
    loadDevices()
  }, [])

  const loadDevices = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getModels()
      setDevices(data)
    } catch (err) {
      setError(err.message || 'Failed to load devices')
    } finally {
      setLoading(false)
    }
  }

  const categories = [...new Set(devices.map(d => d.category))].sort()

  const filteredDevices = devices.filter(device => {
    const matchesSearch = 
      device.brand?.toLowerCase().includes(filter.toLowerCase()) ||
      device.modelName?.toLowerCase().includes(filter.toLowerCase())
    
    const matchesCategory = !categoryFilter || device.category === categoryFilter

    return matchesSearch && matchesCategory
  })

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
    <div className="page browse-page">
      <h1 className="page-title">Browse Devices</h1>
      <p className="page-subtitle">
        View all available device models. Log in to check availability and make reservations.
      </p>

      {error && (
        <div className="alert alert-error">
          {error}
          <button className="btn btn-secondary" onClick={loadDevices}>
            Retry
          </button>
        </div>
      )}

      <div className="filters">
        <div className="filter-group">
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search by brand or model..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        
        <div className="filter-group">
          <select
            className="form-input category-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {filteredDevices.length === 0 ? (
        <div className="empty-state">
          <h3>No devices found</h3>
          <p>Try adjusting your search or filter criteria</p>
        </div>
      ) : (
        <>
          <p className="results-count">
            Showing {filteredDevices.length} of {devices.length} devices
          </p>
          <div className="card-grid">
            {filteredDevices.map(device => (
              <DeviceCard 
                key={device.modelId} 
                device={device}
                showAvailability={false}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default Browse
