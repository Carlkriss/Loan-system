import { useState, useEffect } from 'react'
import { useApi } from '../hooks/useApi'
import LoanCard from '../components/LoanCard'
import './StaffDashboard.css'

function StaffDashboard() {
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [filter, setFilter] = useState('all') // 'all', 'reserved', 'collected'
  const [searchQuery, setSearchQuery] = useState('')

  const { getActiveLoans, collectDevice, returnDevice } = useApi()

  useEffect(() => {
    loadLoans()
  }, [])

  const loadLoans = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getActiveLoans()
      setLoans(data)
    } catch (err) {
      setError(err.message || 'Failed to load loans')
    } finally {
      setLoading(false)
    }
  }

  const handleCollect = async (loanId) => {
    try {
      setProcessingId(loanId)
      setError(null)
      setSuccessMessage('')
      
      await collectDevice(loanId)
      
      setSuccessMessage('Device marked as collected. Confirmation email sent.')
      await loadLoans()
    } catch (err) {
      setError(err.message)
    } finally {
      setProcessingId(null)
    }
  }

  const handleReturn = async (loanId) => {
    try {
      setProcessingId(loanId)
      setError(null)
      setSuccessMessage('')
      
      await returnDevice(loanId)
      
      setSuccessMessage('Device marked as returned. Waitlist notified.')
      await loadLoans()
    } catch (err) {
      setError(err.message)
    } finally {
      setProcessingId(null)
    }
  }

  const filteredLoans = loans.filter(loan => {
    // Filter by status
    if (filter !== 'all' && loan.status !== filter) {
      return false
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return (
        loan.loanId?.toLowerCase().includes(query) ||
        loan.userEmail?.toLowerCase().includes(query) ||
        loan.brand?.toLowerCase().includes(query) ||
        loan.modelName?.toLowerCase().includes(query)
      )
    }

    return true
  })

  const stats = {
    reserved: loans.filter(l => l.status === 'reserved').length,
    collected: loans.filter(l => l.status === 'collected').length,
    overdue: loans.filter(l => {
      if (l.status === 'returned') return false
      return new Date(l.dueAt) < new Date()
    }).length
  }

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
    <div className="page staff-dashboard-page">
      <h1 className="page-title">Staff Dashboard</h1>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{stats.reserved}</span>
          <span className="stat-label">Pending Pickup</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.collected}</span>
          <span className="stat-label">On Loan</span>
        </div>
        <div className="stat-card warning">
          <span className="stat-value">{stats.overdue}</span>
          <span className="stat-label">Overdue</span>
        </div>
      </div>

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

      {/* Filters */}
      <div className="dashboard-header">
        <div className="filter-tabs">
          <button
            className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Active
          </button>
          <button
            className={`filter-tab ${filter === 'reserved' ? 'active' : ''}`}
            onClick={() => setFilter('reserved')}
          >
            Pending Pickup
          </button>
          <button
            className={`filter-tab ${filter === 'collected' ? 'active' : ''}`}
            onClick={() => setFilter('collected')}
          >
            On Loan
          </button>
        </div>

        <div className="dashboard-actions">
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search by loan ID, user, device..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button className="btn btn-secondary" onClick={loadLoans}>
            Refresh
          </button>
        </div>
      </div>

      {/* Loans List */}
      {filteredLoans.length === 0 ? (
        <div className="empty-state">
          <h3>No loans found</h3>
          <p>
            {filter !== 'all' 
              ? `No ${filter} loans at the moment.`
              : 'No active loans in the system.'}
          </p>
        </div>
      ) : (
        <div className="loans-list">
          {filteredLoans.map(loan => (
            <LoanCard
              key={loan.loanId}
              loan={loan}
              showStaffActions={true}
              onCollect={handleCollect}
              onReturn={handleReturn}
              isProcessing={processingId === loan.loanId}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default StaffDashboard
