import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Auth0Provider } from '@auth0/auth0-react'
import App from './App.jsx'
import './index.css'

const domain = import.meta.env.VITE_AUTH0_DOMAIN || 'placeholder.auth0.com'
const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID || 'placeholder-client-id'
const audience = import.meta.env.VITE_AUTH0_AUDIENCE || 'https://placeholder-api'

// Check if Auth0 is properly configured (not using placeholder values)
const isAuth0Configured = 
  import.meta.env.VITE_AUTH0_DOMAIN && 
  import.meta.env.VITE_AUTH0_CLIENT_ID &&
  !import.meta.env.VITE_AUTH0_DOMAIN.includes('placeholder') &&
  !import.meta.env.VITE_AUTH0_DOMAIN.includes('YOUR_') &&
  !import.meta.env.VITE_AUTH0_CLIENT_ID.includes('YOUR_')

// Store config check globally for components to access
window.__AUTH0_CONFIGURED__ = isAuth0Configured

console.log('Auth0 configured:', isAuth0Configured, '- Dev mode:', !isAuth0Configured)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Auth0Provider
        domain={domain}
        clientId={clientId}
        authorizationParams={{
          redirect_uri: window.location.origin,
          audience: audience,
          scope: 'openid profile email'
        }}
        cacheLocation="localstorage"
        skipRedirectCallback={!isAuth0Configured}
      >
        <App />
      </Auth0Provider>
    </BrowserRouter>
  </React.StrictMode>
)
