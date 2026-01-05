import './DeviceCard.css'

function DeviceCard({ 
  device, 
  showAvailability = false, 
  onReserve, 
  onSubscribe,
  isReserving = false,
  isSubscribing = false
}) {
  const isAvailable = device.availableCount > 0

  return (
    <div className="device-card">
      <div className="device-card-header">
        <span className="device-category">{device.category}</span>
        {showAvailability && (
          <span className={`device-availability ${isAvailable ? 'available' : 'unavailable'}`}>
            {device.availableCount} / {device.totalCount} available
          </span>
        )}
      </div>
      
      <h3 className="device-name">{device.brand} {device.modelName}</h3>
      
      {device.description && (
        <p className="device-description">{device.description}</p>
      )}

      {showAvailability && (
        <div className="device-card-actions">
          {isAvailable ? (
            <button
              className="btn btn-primary"
              onClick={() => onReserve?.(device.modelId)}
              disabled={isReserving}
            >
              {isReserving ? 'Reserving...' : 'Reserve'}
            </button>
          ) : (
            <button
              className="btn btn-secondary"
              onClick={() => onSubscribe?.(device.modelId)}
              disabled={isSubscribing}
            >
              {isSubscribing ? 'Subscribing...' : 'Notify When Available'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default DeviceCard
