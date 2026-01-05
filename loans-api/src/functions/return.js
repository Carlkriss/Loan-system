/**
 * POST /api/return
 * Mark a collected device as returned - Staff only
 */
const { app } = require('@azure/functions');
const { returnDevice } = require('../services/loanService');
const { requireAuth, authErrorResponse } = require('../middleware/auth');
const { notifyDeviceReturned } = require('../services/notificationService');
const { getCorrelationId, correlationHeaders, createCorrelatedLogger } = require('../middleware/correlation');
const { trackReturn, trackRequest, trackException } = require('../services/metricsService');

app.http('return', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'return',
  handler: async (request, context) => {
    const correlationId = getCorrelationId(request);
    const log = createCorrelatedLogger(context, correlationId);
    const startTime = Date.now();
    
    log('info', 'Processing return request', { endpoint: '/api/return' });

    // Authentication & Authorization - Staff only
    const auth = await requireAuth(request, ['staff']);
    if (!auth.success) {
      log('warn', 'Auth failed', { error: auth.error });
      trackRequest('return', auth.statusCode, Date.now() - startTime, false, correlationId);
      return {
        ...authErrorResponse(auth.statusCode, auth.error),
        headers: correlationHeaders(correlationId)
      };
    }

    try {
      const body = await request.json();
      const { loanId } = body;

      // Validate input
      if (!loanId) {
        log('warn', 'Missing loanId');
        trackRequest('return', 400, Date.now() - startTime, false, correlationId);
        return {
          status: 400,
          headers: correlationHeaders(correlationId),
          body: JSON.stringify({
            success: false,
            error: 'Missing required field: loanId',
            correlationId
          })
        };
      }

      // Use authenticated staff ID
      const staffId = auth.user.sub;

      log('info', 'Returning device', { loanId, staffId });

      // Return device
      const result = await returnDevice(loanId, staffId);

      // Track successful return
      trackReturn(result.modelId, loanId, correlationId);
      trackRequest('return', 200, Date.now() - startTime, true, correlationId);

      log('info', 'Return successful', { loanId, instanceId: result.instanceId });

      // Send confirmation to student + notify waitlist (async, don't block response)
      notifyDeviceReturned(result, context).catch(err => 
        log('error', 'Notification failed', { error: err.message })
      );

      return {
        status: 200,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({ ...result, correlationId })
      };

    } catch (error) {
      log('error', 'Error returning device', { error: error.message });
      trackException(error, correlationId);

      if (error.message.includes('not found')) {
        trackRequest('return', 404, Date.now() - startTime, false, correlationId);
        return {
          status: 404,
          headers: correlationHeaders(correlationId),
          body: JSON.stringify({
            success: false,
            error: 'Loan not found',
            message: error.message,
            correlationId
          })
        };
      }

      if (error.message.includes('Cannot return')) {
        trackRequest('return', 400, Date.now() - startTime, false, correlationId);
        return {
          status: 400,
          headers: correlationHeaders(correlationId),
          body: JSON.stringify({
            success: false,
            error: 'Invalid operation',
            message: error.message,
            correlationId
          })
        };
      }

      trackRequest('return', 500, Date.now() - startTime, false, correlationId);
      return {
        status: 500,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({
          success: false,
          error: 'Failed to return device',
          message: error.message,
          correlationId
        })
      };
    }
  }
});
