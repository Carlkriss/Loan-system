import { Link } from 'react-router-dom'
import { useAuth0 } from '@auth0/auth0-react'
import { useRole } from '../hooks/useRole'
import './Unauthorized.css'

function Unauthorized() {
  const { isAuthenticated, logout } = useAuth0()
  const { role } = useRole()

  return (
    <div className="page unauthorized-page">
      <div className="unauthorized-content">
        <div className="unauthorized-icon">🚫</div>
        <h1>Access Denied</h1>
        <p className="unauthorized-message">
          You don't have permission to access this page.
        </p>
        
        {isAuthenticated && (
          <p className="role-info">
            Your current role: <strong>{role || 'Unknown'}</strong>
          </p>
        )}

        <div className="unauthorized-actions">
          <Link to="/" className="btn btn-primary">
            Go to Home
          </Link>
          {isAuthenticated && (
            <button
              className="btn btn-secondary"
              onClick={() => logout({ 
                logoutParams: { returnTo: window.location.origin } 
              })}
            >
              Log Out & Switch Account
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default Unauthorized
