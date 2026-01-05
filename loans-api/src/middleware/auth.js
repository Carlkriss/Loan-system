/**
 * JWT Authentication Middleware
 * Validates Auth0 JWT tokens and extracts user info
 */
const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

// JWKS client for fetching Auth0 public keys
let client = null;

/**
 * Get or create JWKS client
 */
function getJwksClient() {
  if (!client) {
    const domain = process.env.AUTH0_DOMAIN;
    if (!domain) {
      throw new Error('AUTH0_DOMAIN environment variable not set');
    }
    
    client = jwksClient({
      jwksUri: `https://${domain}/.well-known/jwks.json`,
      cache: true,
      cacheMaxEntries: 5,
      cacheMaxAge: 600000 // 10 minutes
    });
  }
  return client;
}

/**
 * Get signing key from JWKS
 */
function getSigningKey(header, callback) {
  const jwks = getJwksClient();
  jwks.getSigningKey(header.kid, (err, key) => {
    if (err) {
      callback(err, null);
      return;
    }
    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
}

/**
 * Verify JWT token
 * @param {string} token - JWT token to verify
 * @returns {Promise<Object>} Decoded token payload
 */
function verifyToken(token) {
  return new Promise((resolve, reject) => {
    const audience = process.env.AUTH0_AUDIENCE;
    const domain = process.env.AUTH0_DOMAIN;

    if (!audience || !domain) {
      reject(new Error('AUTH0_AUDIENCE and AUTH0_DOMAIN must be set'));
      return;
    }

    const options = {
      audience: audience,
      issuer: `https://${domain}/`,
      algorithms: ['RS256']
    };

    jwt.verify(token, getSigningKey, options, (err, decoded) => {
      if (err) {
        reject(err);
      } else {
        resolve(decoded);
      }
    });
  });
}

/**
 * Extract Bearer token from Authorization header
 * @param {Object} request - HTTP request object
 * @returns {string|null} Token or null
 */
function extractToken(request) {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return null;
  }

  return parts[1];
}

/**
 * Extract roles from JWT token
 * @param {Object} decodedToken - Decoded JWT payload
 * @returns {Array<string>} User roles
 */
function extractRoles(decodedToken) {
  const namespace = process.env.AUTH0_AUDIENCE || 'https://campus-loan-api';
  const rolesKey = `${namespace}/roles`;
  
  return decodedToken[rolesKey] || [];
}

/**
 * Authentication middleware
 * Validates JWT and attaches user info to request
 * @param {Object} request - HTTP request
 * @returns {Promise<{success: boolean, user?: Object, error?: string, statusCode?: number}>}
 */
async function authenticate(request) {
  const token = extractToken(request);

  if (!token) {
    return {
      success: false,
      error: 'No authorization token provided',
      statusCode: 401
    };
  }

  try {
    const decoded = await verifyToken(token);
    const roles = extractRoles(decoded);

    return {
      success: true,
      user: {
        sub: decoded.sub,
        email: decoded.email || decoded.sub,
        roles: roles
      }
    };
  } catch (error) {
    // Handle specific JWT errors
    if (error.name === 'TokenExpiredError') {
      return {
        success: false,
        error: 'Token has expired',
        statusCode: 401
      };
    }
    
    if (error.name === 'JsonWebTokenError') {
      return {
        success: false,
        error: 'Invalid token',
        statusCode: 401
      };
    }

    return {
      success: false,
      error: 'Authentication failed',
      statusCode: 401
    };
  }
}

/**
 * Authorization middleware - check if user has required role
 * @param {Object} user - User object from authentication
 * @param {Array<string>} allowedRoles - Roles that are allowed
 * @returns {{success: boolean, error?: string, statusCode?: number}}
 */
function authorize(user, allowedRoles) {
  if (!user || !user.roles) {
    return {
      success: false,
      error: 'User has no roles',
      statusCode: 403
    };
  }

  const hasRole = user.roles.some(role => allowedRoles.includes(role));

  if (!hasRole) {
    return {
      success: false,
      error: `Access denied. Required roles: ${allowedRoles.join(' or ')}`,
      statusCode: 403
    };
  }

  return { success: true };
}

/**
 * Combined auth middleware for protected endpoints
 * @param {Object} request - HTTP request
 * @param {Array<string>} allowedRoles - Roles that can access this endpoint
 * @returns {Promise<{success: boolean, user?: Object, error?: string, statusCode?: number}>}
 */
async function requireAuth(request, allowedRoles = []) {
  // First authenticate
  const authResult = await authenticate(request);
  
  if (!authResult.success) {
    return authResult;
  }

  // If roles specified, authorize
  if (allowedRoles.length > 0) {
    const authzResult = authorize(authResult.user, allowedRoles);
    
    if (!authzResult.success) {
      return authzResult;
    }
  }

  return authResult;
}

/**
 * Create error response for auth failures
 * @param {number} statusCode - HTTP status code
 * @param {string} error - Error message
 * @returns {Object} HTTP response object
 */
function authErrorResponse(statusCode, error) {
  return {
    status: statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      success: false,
      error: statusCode === 401 ? 'Unauthorized' : 'Forbidden',
      message: error
    })
  };
}

module.exports = {
  authenticate,
  authorize,
  requireAuth,
  authErrorResponse,
  extractToken,
  extractRoles,
  verifyToken
};
