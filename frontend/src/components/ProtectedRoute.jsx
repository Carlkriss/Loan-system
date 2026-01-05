import { Navigate } from 'react-router-dom'
import { useAuth0 } from '@auth0/auth0-react'
import { useRole } from '../hooks/useRole'

function ProtectedRoute({ children, roles = [] }) {
  const { isAuthenticated, isLoading, loginWithRedirect } = useAuth0()
  const { hasRole } = useRole()

  // Check if Auth0 is configured
  const isAuth0Configured = window.__AUTH0_CONFIGURED__

  // Dev mode: check localStorage for mock user
  const devUser = localStorage.getItem('devMockUser')
  const isDevMode = !isAuth0Configured && devUser

  if (isLoading && isAuth0Configured) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  // In dev mode with mock user, allow access
  if (isDevMode) {
    const mockUser = JSON.parse(devUser)
    // Check role if required
    if (roles.length > 0 && !roles.includes(mockUser.role)) {
      return <Navigate to="/unauthorized" replace />
    }
    return children
  }

  // Auth0 not configured and no dev user - show dev mode prompt
  if (!isAuth0Configured && !isAuthenticated) {
    return children // Allow access in dev mode
  }

  if (!isAuthenticated && isAuth0Configured) {
    // Redirect to login
    loginWithRedirect({
      appState: { returnTo: window.location.pathname }
    })
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Redirecting to login...</p>
      </div>
    )
  }

  // Check role if required
  if (roles.length > 0 && !hasRole(roles)) {
    return <Navigate to="/unauthorized" replace />
  }

  return children
}

export default ProtectedRoute
