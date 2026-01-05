import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth0 } from '@auth0/auth0-react'
import { useRole } from '../hooks/useRole'
import './Home.css'

function Home() {
  const { isAuthenticated, loginWithRedirect } = useAuth0()
  const { role, isStaff, isStudent } = useRole()
  const [showDevLogin, setShowDevLogin] = useState(false)

  const isAuth0Configured = window.__AUTH0_CONFIGURED__
  const devUser = localStorage.getItem('devMockUser')
  const isDevLoggedIn = devUser !== null
  const effectivelyLoggedIn = isAuthenticated || isDevLoggedIn

  const handleDevLogin = (selectedRole) => {
    localStorage.setItem('devMockUser', JSON.stringify({
      name: selectedRole === 'staff' ? 'Staff User' : 'Student User',
      email: selectedRole === 'staff' ? 'staff@university.edu' : 'student@university.edu',
      role: selectedRole
    }))
    setShowDevLogin(false)
    window.location.reload()
  }

  const handleLoginClick = () => {
    if (isAuth0Configured) {
      loginWithRedirect()
    } else {
      setShowDevLogin(true)
    }
  }

  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-content">
          <h1>Campus Device Loan System</h1>
          <p className="hero-subtitle">
            Borrow laptops, tablets, and other devices for your studies. 
            Reserve online and pick up at the library.
          </p>
          
          <div className="hero-actions">
            <Link to="/browse" className="btn btn-primary btn-lg">
              Browse Devices
            </Link>
            {!effectivelyLoggedIn && (
              <button 
                className="btn btn-secondary btn-lg"
                onClick={handleLoginClick}
              >
                Log In to Reserve
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="features">
        <h2>How It Works</h2>
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon">🔍</div>
            <h3>Browse</h3>
            <p>View available device models and their specifications</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📅</div>
            <h3>Reserve</h3>
            <p>Log in with your student account and reserve a device</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📍</div>
            <h3>Collect</h3>
            <p>Pick up your device at the library service desk</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">↩️</div>
            <h3>Return</h3>
            <p>Return within 2 days to avoid late fees</p>
          </div>
        </div>
      </section>

      {effectivelyLoggedIn && (
        <section className="quick-links">
          <h2>Quick Links</h2>
          <div className="quick-links-grid">
            <Link to="/availability" className="quick-link-card">
              <span className="quick-link-icon">📊</span>
              <span className="quick-link-text">Check Availability</span>
            </Link>

            {isStudent() && (
              <Link to="/my-reservations" className="quick-link-card">
                <span className="quick-link-icon">📋</span>
                <span className="quick-link-text">My Reservations</span>
              </Link>
            )}

            {isStaff() && (
              <Link to="/staff" className="quick-link-card">
                <span className="quick-link-icon">⚙️</span>
                <span className="quick-link-text">Staff Dashboard</span>
              </Link>
            )}
          </div>
          
          <div className="user-role-info">
            <p>Logged in as: <strong>{role}</strong>
              {isDevLoggedIn && <span className="dev-mode-tag"> (Dev Mode)</span>}
            </p>
          </div>
        </section>
      )}

      {/* Dev login modal */}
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
    </div>
  )
}

export default Home
