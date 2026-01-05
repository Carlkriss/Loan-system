import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth0 } from '@auth0/auth0-react'
import { useRole } from '../hooks/useRole'
import './Navbar.css'

function Navbar() {
  const { isAuthenticated, loginWithRedirect, logout, user } = useAuth0()
  const { role, isStaff, isStudent } = useRole()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showDevLogin, setShowDevLogin] = useState(false)

  const isAuth0Configured = window.__AUTH0_CONFIGURED__
  const devUser = localStorage.getItem('devMockUser')
  const isDevLoggedIn = devUser !== null

  const isActive = (path) => location.pathname === path

  const handleDevLogin = (selectedRole) => {
    localStorage.setItem('devMockUser', JSON.stringify({
      name: selectedRole === 'staff' ? 'Staff User' : 'Student User',
      email: selectedRole === 'staff' ? 'staff@university.edu' : 'student@university.edu',
      role: selectedRole
    }))
    setShowDevLogin(false)
    window.location.reload()
  }

  const handleDevLogout = () => {
    localStorage.removeItem('devMockUser')
    window.location.reload()
  }

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen)
  }

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  const effectivelyLoggedIn = isAuthenticated || isDevLoggedIn
  const displayName = isDevLoggedIn 
    ? JSON.parse(devUser).name 
    : (user?.name || user?.email)
  const displayRole = role

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand" onClick={closeMobileMenu}>
          📱 Campus Device Loans
        </Link>

        <button className="mobile-menu-btn" onClick={toggleMobileMenu}>
          {mobileMenuOpen ? '✕' : '☰'}
        </button>

        <div className={`navbar-links ${mobileMenuOpen ? 'open' : ''}`}>
          <Link 
            to="/browse" 
            className={`nav-link ${isActive('/browse') ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            Browse Devices
          </Link>

          {effectivelyLoggedIn && (
            <Link 
              to="/availability" 
              className={`nav-link ${isActive('/availability') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              Availability
            </Link>
          )}

          {effectivelyLoggedIn && isStudent() && (
            <Link 
              to="/my-reservations" 
              className={`nav-link ${isActive('/my-reservations') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              My Reservations
            </Link>
          )}

          {effectivelyLoggedIn && isStaff() && (
            <Link 
              to="/staff" 
              className={`nav-link ${isActive('/staff') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              Staff Dashboard
            </Link>
          )}

          {/* Mobile auth section */}
          <div className="mobile-auth">
            {effectivelyLoggedIn ? (
              <>
                <div className="mobile-user-info">
                  <span className="user-name">{displayName}</span>
                  <span className="user-role">{displayRole}</span>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    closeMobileMenu()
                    if (isDevLoggedIn) {
                      handleDevLogout()
                    } else {
                      logout({ logoutParams: { returnTo: window.location.origin } })
                    }
                  }}
                >
                  Log Out
                </button>
              </>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => {
                  closeMobileMenu()
                  if (isAuth0Configured) {
                    loginWithRedirect()
                  } else {
                    setShowDevLogin(true)
                  }
                }}
              >
                Log In
              </button>
            )}
          </div>
        </div>

        <div className="navbar-auth">
          {effectivelyLoggedIn ? (
            <div className="user-menu">
              <div className="user-info">
                {user?.picture && !isDevLoggedIn && (
                  <img 
                    src={user.picture} 
                    alt={user.name} 
                    className="user-avatar"
                  />
                )}
                {isDevLoggedIn && (
                  <div className="dev-avatar">
                    {displayRole === 'staff' ? '👔' : '🎓'}
                  </div>
                )}
                <div className="user-details">
                  <span className="user-name">{displayName}</span>
                  <span className="user-role">
                    {displayRole || 'User'}
                    {isDevLoggedIn && <span className="dev-badge">DEV</span>}
                  </span>
                </div>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  if (isDevLoggedIn) {
                    handleDevLogout()
                  } else {
                    logout({ logoutParams: { returnTo: window.location.origin } })
                  }
                }}
              >
                Log Out
              </button>
            </div>
          ) : (
            <button
              className="btn btn-primary"
              onClick={() => {
                if (isAuth0Configured) {
                  loginWithRedirect()
                } else {
                  setShowDevLogin(true)
                }
              }}
            >
              Log In
            </button>
          )}
        </div>
      </div>

      {/* Dev mode login modal */}
      {showDevLogin && (
        <div className="dev-login-overlay" onClick={() => setShowDevLogin(false)}>
          <div className="dev-login-modal" onClick={e => e.stopPropagation()}>
            <h3>Development Mode Login</h3>
            <p>Auth0 is not configured. Select a role to test:</p>
            <div className="dev-login-buttons">
              <button 
                className="btn btn-primary"
                onClick={() => handleDevLogin('student')}
              >
                🎓 Login as Student
              </button>
              <button 
                className="btn btn-secondary"
                onClick={() => handleDevLogin('staff')}
              >
                👔 Login as Staff
              </button>
            </div>
            <button 
              className="dev-login-cancel"
              onClick={() => setShowDevLogin(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </nav>
  )
}

export default Navbar
