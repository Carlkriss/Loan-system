import { useState, useEffect } from 'react'
import { useApi } from '../hooks/useApi'
import LoanCard from '../components/LoanCard'
import './MyReservations.css'

function MyReservations() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('active') // 'active', 'all', 'returned'

  const { getMyReservations } = useApi()

  useEffect(() => {
    loadReservations()
  }, [])

  const loadReservations = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getMyReservations()
      setReservations(data)
    } catch (err) {
      setError(err.message || 'Failed to load reservations')
    } finally {
      setLoading(false)
    }
  }

  const filteredReservations = reservations.filter(res => {
    if (filter === 'active') {
      return res.status !== 'returned'
    }
    if (filter === 'returned') {
      return res.status === 'returned'
    }
    return true
  })

  const activeCount = reservations.filter(r => r.status !== 'returned').length
  const returnedCount = reservations.filter(r => r.status === 'returned').length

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
    <div className="page my-reservations-page">
      <h1 className="page-title">My Reservations</h1>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      <div className="reservations-header">
        <div className="filter-tabs">
          <button
            className={`filter-tab ${filter === 'active' ? 'active' : ''}`}
            onClick={() => setFilter('active')}
          >
            Active ({activeCount})
          </button>
          <button
            className={`filter-tab ${filter === 'returned' ? 'active' : ''}`}
            onClick={() => setFilter('returned')}
          >
            Returned ({returnedCount})
          </button>
          <button
            className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({reservations.length})
          </button>
        </div>
        <button className="btn btn-secondary" onClick={loadReservations}>
          Refresh
        </button>
      </div>

      {filteredReservations.length === 0 ? (
        <div className="empty-state">
          <h3>No {filter !== 'all' ? filter : ''} reservations</h3>
          <p>
            {filter === 'active' 
              ? 'You have no active device loans. Browse available devices to make a reservation.'
              : 'No reservations to display.'}
          </p>
        </div>
      ) : (
        <div className="reservations-list">
          {filteredReservations.map(reservation => (
            <LoanCard
              key={reservation.loanId}
              loan={reservation}
              showStaffActions={false}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default MyReservations
