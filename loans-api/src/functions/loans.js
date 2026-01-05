/**
 * GET /api/loans
 * Get all loans - Staff only
 * GET /api/loans/my - Get current user's loans - Any authenticated user
 */
const { app } = require('@azure/functions');
const { getAllLoans, getUserLoans } = require('../services/loanService');
const { requireAuth, authErrorResponse } = require('../middleware/auth');

// Staff endpoint - get all loans
app.http('getAllLoans', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'loans',
  handler: async (request, context) => {
    context.log('Processing GET /api/loans request');

    // Authentication & Authorization - Staff only
    const auth = await requireAuth(request, ['staff']);
    if (!auth.success) {
      context.log(`Auth failed: ${auth.error}`);
      return authErrorResponse(auth.statusCode, auth.error);
    }

    try {
      const loans = await getAllLoans();

      return {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: true,
          count: loans.length,
          data: loans
        })
      };

    } catch (error) {
      context.error('Error fetching loans:', error);

      return {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: 'Failed to fetch loans',
          message: error.message
        })
      };
    }
  }
});

// User endpoint - get own loans
app.http('getMyLoans', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'loans/my',
  handler: async (request, context) => {
    context.log('Processing GET /api/loans/my request');

    // Authentication only - any authenticated user
    const auth = await requireAuth(request);
    if (!auth.success) {
      context.log(`Auth failed: ${auth.error}`);
      return authErrorResponse(auth.statusCode, auth.error);
    }

    try {
      const loans = await getUserLoans(auth.user.sub);

      return {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: true,
          count: loans.length,
          data: loans
        })
      };

    } catch (error) {
      context.error('Error fetching user loans:', error);

      return {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: 'Failed to fetch your loans',
          message: error.message
        })
      };
    }
  }
});
