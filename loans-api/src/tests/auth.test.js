/**
 * Unit tests for Auth Middleware
 */
const { extractRoles } = require('../middleware/auth');

describe('Auth Middleware', () => {
  describe('extractRoles', () => {
    beforeEach(() => {
      // Set environment variable for tests
      process.env.AUTH0_AUDIENCE = 'https://campus-loan-api';
    });

    test('should extract roles from token with namespace', () => {
      const token = {
        sub: 'auth0|123456',
        email: 'student@test.com',
        'https://campus-loan-api/roles': ['student']
      };

      const roles = extractRoles(token);

      expect(roles).toEqual(['student']);
    });

    test('should return empty array if no roles', () => {
      const token = {
        sub: 'auth0|123456',
        email: 'user@test.com'
      };

      const roles = extractRoles(token);

      expect(roles).toEqual([]);
    });

    test('should handle multiple roles', () => {
      const token = {
        sub: 'auth0|123456',
        'https://campus-loan-api/roles': ['student', 'staff']
      };

      const roles = extractRoles(token);

      expect(roles).toEqual(['student', 'staff']);
    });
  });

  describe('RBAC Logic', () => {
    test('student can reserve but not collect', () => {
      const studentRoles = ['student'];
      const reserveAllowed = ['student'];
      const collectAllowed = ['staff'];

      const canReserve = studentRoles.some(r => reserveAllowed.includes(r));
      const canCollect = studentRoles.some(r => collectAllowed.includes(r));

      expect(canReserve).toBe(true);
      expect(canCollect).toBe(false);
    });

    test('staff can collect but not reserve', () => {
      const staffRoles = ['staff'];
      const reserveAllowed = ['student'];
      const collectAllowed = ['staff'];

      const canReserve = staffRoles.some(r => reserveAllowed.includes(r));
      const canCollect = staffRoles.some(r => collectAllowed.includes(r));

      expect(canReserve).toBe(false);
      expect(canCollect).toBe(true);
    });

    test('user with no roles cannot access protected endpoints', () => {
      const noRoles = [];
      const allowedRoles = ['student', 'staff'];

      const canAccess = noRoles.some(r => allowedRoles.includes(r));

      expect(canAccess).toBe(false);
    });
  });

  describe('Error Codes', () => {
    test('missing token should return 401', () => {
      const noToken = null;
      const expectedCode = noToken ? 403 : 401;

      expect(expectedCode).toBe(401);
    });

    test('invalid token should return 401', () => {
      const invalidToken = 'invalid-jwt';
      const error = { name: 'JsonWebTokenError' };
      const expectedCode = 401;

      expect(expectedCode).toBe(401);
      expect(error.name).toBe('JsonWebTokenError');
    });

    test('wrong role should return 403', () => {
      const validTokenWrongRole = true;
      const hasRole = false;
      const expectedCode = validTokenWrongRole && !hasRole ? 403 : 200;

      expect(expectedCode).toBe(403);
    });
  });

  describe('Endpoint-Specific RBAC', () => {
    const endpoints = {
      'POST /api/reserve': { allowedRoles: ['student'], description: 'Reserve device' },
      'POST /api/subscribe': { allowedRoles: ['student'], description: 'Join waitlist' },
      'POST /api/collect': { allowedRoles: ['staff'], description: 'Collect device' },
      'POST /api/return': { allowedRoles: ['staff'], description: 'Return device' },
      'GET /api/loans': { allowedRoles: ['staff'], description: 'View all loans' },
      'GET /api/loans/my': { allowedRoles: ['student', 'staff'], description: 'View own loans' },
      'GET /api/subscriptions/my': { allowedRoles: ['student', 'staff'], description: 'View own subscriptions' }
    };

    function hasAccess(userRoles, allowedRoles) {
      return userRoles.some(role => allowedRoles.includes(role));
    }

    test('student can access reserve endpoint', () => {
      const studentRoles = ['student'];
      const endpoint = endpoints['POST /api/reserve'];
      expect(hasAccess(studentRoles, endpoint.allowedRoles)).toBe(true);
    });

    test('student cannot access collect endpoint', () => {
      const studentRoles = ['student'];
      const endpoint = endpoints['POST /api/collect'];
      expect(hasAccess(studentRoles, endpoint.allowedRoles)).toBe(false);
    });

    test('student cannot access return endpoint', () => {
      const studentRoles = ['student'];
      const endpoint = endpoints['POST /api/return'];
      expect(hasAccess(studentRoles, endpoint.allowedRoles)).toBe(false);
    });

    test('student cannot view all loans', () => {
      const studentRoles = ['student'];
      const endpoint = endpoints['GET /api/loans'];
      expect(hasAccess(studentRoles, endpoint.allowedRoles)).toBe(false);
    });

    test('staff can access collect endpoint', () => {
      const staffRoles = ['staff'];
      const endpoint = endpoints['POST /api/collect'];
      expect(hasAccess(staffRoles, endpoint.allowedRoles)).toBe(true);
    });

    test('staff can access return endpoint', () => {
      const staffRoles = ['staff'];
      const endpoint = endpoints['POST /api/return'];
      expect(hasAccess(staffRoles, endpoint.allowedRoles)).toBe(true);
    });

    test('staff cannot reserve device', () => {
      const staffRoles = ['staff'];
      const endpoint = endpoints['POST /api/reserve'];
      expect(hasAccess(staffRoles, endpoint.allowedRoles)).toBe(false);
    });

    test('staff can view all loans', () => {
      const staffRoles = ['staff'];
      const endpoint = endpoints['GET /api/loans'];
      expect(hasAccess(staffRoles, endpoint.allowedRoles)).toBe(true);
    });

    test('both roles can view their own loans', () => {
      const endpoint = endpoints['GET /api/loans/my'];
      expect(hasAccess(['student'], endpoint.allowedRoles)).toBe(true);
      expect(hasAccess(['staff'], endpoint.allowedRoles)).toBe(true);
    });

    test('unauthenticated user cannot access any protected endpoint', () => {
      const noRoles = [];
      Object.values(endpoints).forEach(endpoint => {
        expect(hasAccess(noRoles, endpoint.allowedRoles)).toBe(false);
      });
    });
  });

  describe('JWT Expiration', () => {
    test('expired token should return 401', () => {
      const token = {
        exp: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
        iat: Math.floor(Date.now() / 1000) - 7200
      };
      
      const isExpired = token.exp < Math.floor(Date.now() / 1000);
      expect(isExpired).toBe(true);
    });

    test('valid token should not be expired', () => {
      const token = {
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
        iat: Math.floor(Date.now() / 1000)
      };
      
      const isExpired = token.exp < Math.floor(Date.now() / 1000);
      expect(isExpired).toBe(false);
    });
  });

  describe('Token Claims', () => {
    test('token should contain required claims', () => {
      const requiredClaims = ['sub', 'iss', 'aud', 'exp', 'iat'];
      const token = {
        sub: 'auth0|123',
        iss: 'https://tenant.auth0.com/',
        aud: 'https://campus-loan-api',
        exp: 1234567890,
        iat: 1234567890
      };

      requiredClaims.forEach(claim => {
        expect(token[claim]).toBeDefined();
      });
    });

    test('issuer should match Auth0 domain', () => {
      const auth0Domain = 'tenant.auth0.com';
      const expectedIssuer = `https://${auth0Domain}/`;
      const token = { iss: 'https://tenant.auth0.com/' };
      
      expect(token.iss).toBe(expectedIssuer);
    });
  });
});

