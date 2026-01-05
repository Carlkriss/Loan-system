import './LoanCard.css'

function LoanCard({ loan, onCollect, onReturn, isProcessing = false, showStaffActions = false }) {
  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString()
  }

  const getStatusBadge = (status) => {
    const statusMap = {
      reserved: { class: 'badge-reserved', label: 'Reserved' },
      collected: { class: 'badge-loaned', label: 'Collected' },
      returned: { class: 'badge-returned', label: 'Returned' }
    }
    const config = statusMap[status] || { class: '', label: status }
    return <span className={`badge ${config.class}`}>{config.label}</span>
  }

  const isOverdue = () => {
    if (loan.status === 'returned' || !loan.dueAt) return false
    return new Date(loan.dueAt) < new Date()
  }

  return (
    <div className={`loan-card ${isOverdue() ? 'overdue' : ''}`}>
      <div className="loan-card-header">
        <div className="loan-device-info">
          <h4 className="loan-device-name">
            {loan.brand} {loan.modelName}
          </h4>
          <span className="loan-id">Loan #{loan.loanId?.slice(-8)}</span>
        </div>
        {getStatusBadge(loan.status)}
      </div>

      <div className="loan-details">
        <div className="loan-detail">
          <span className="detail-label">Reserved</span>
          <span className="detail-value">{formatDate(loan.reservedAt)}</span>
        </div>
        
        {loan.collectedAt && (
          <div className="loan-detail">
            <span className="detail-label">Collected</span>
            <span className="detail-value">{formatDate(loan.collectedAt)}</span>
          </div>
        )}

        <div className="loan-detail">
          <span className="detail-label">Due</span>
          <span className={`detail-value ${isOverdue() ? 'overdue-text' : ''}`}>
            {formatDate(loan.dueAt)}
            {isOverdue() && <span className="overdue-badge">OVERDUE</span>}
          </span>
        </div>

        {loan.returnedAt && (
          <div className="loan-detail">
            <span className="detail-label">Returned</span>
            <span className="detail-value">{formatDate(loan.returnedAt)}</span>
          </div>
        )}

        {loan.userEmail && showStaffActions && (
          <div className="loan-detail">
            <span className="detail-label">User</span>
            <span className="detail-value">{loan.userEmail}</span>
          </div>
        )}

        {loan.deviceId && (
          <div className="loan-detail">
            <span className="detail-label">Device ID</span>
            <span className="detail-value">{loan.deviceId.slice(-8)}</span>
          </div>
        )}
      </div>

      {showStaffActions && (
        <div className="loan-card-actions">
          {loan.status === 'reserved' && (
            <button
              className="btn btn-success"
              onClick={() => onCollect?.(loan.loanId)}
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : 'Mark as Collected'}
            </button>
          )}
          
          {loan.status === 'collected' && (
            <button
              className="btn btn-primary"
              onClick={() => onReturn?.(loan.loanId)}
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : 'Mark as Returned'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default LoanCard
