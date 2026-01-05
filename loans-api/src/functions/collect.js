/**
 * POST /api/collect
 * Mark a reserved device as collected - Staff only
 */
const { app } = require('@azure/functions');
const { collectDevice } = require('../services/loanService');
const { requireAuth, authErrorResponse } = require('../middleware/auth');
const { notifyDeviceCollected } = require('../services/notificationService');
const { getCorrelationId, correlationHeaders, createCorrelatedLogger } = require('../middleware/correlation');
const { trackCollection, trackRequest, trackException } = require('../services/metricsService');

app.http('collect', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'collect',
  handler: async (request, context) => {
    const correlationId = getCorrelationId(request);
    const log = createCorrelatedLogger(context, correlationId);
    const startTime = Date.now();
    
    log('info', 'Processing collect request', { endpoint: '/api/collect' });

    // Authentication & Authorization - Staff only
    const auth = await requireAuth(request, ['staff']);
    if (!auth.success) {
      log('warn', 'Auth failed', { error: auth.error });
      trackRequest('collect', auth.statusCode, Date.now() - startTime, false, correlationId);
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
        trackRequest('collect', 400, Date.now() - startTime, false, correlationId);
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

      log('info', 'Collecting device', { loanId, staffId });

      // Collect device
      const result = await collectDevice(loanId, staffId);

      // Track successful collection
      trackCollection(result.modelId, loanId, correlationId);
      trackRequest('collect', 200, Date.now() - startTime, true, correlationId);

      log('info', 'Collection successful', { loanId, instanceId: result.instanceId });

      // Send confirmation email to student (async, don't block response)
      notifyDeviceCollected(result, context).catch(err => 
        log('error', 'Notification failed', { error: err.message })
      );

      return {
        status: 200,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({ ...result, correlationId })
      };

    } catch (error) {
      log('error', 'Error collecting device', { error: error.message });
      trackException(error, correlationId);

      if (error.message.includes('not found')) {
        trackRequest('collect', 404, Date.now() - startTime, false, correlationId);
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

      if (error.message.includes('Cannot collect')) {
        trackRequest('collect', 400, Date.now() - startTime, false, correlationId);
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

      trackRequest('collect', 500, Date.now() - startTime, false, correlationId);
      return {
        status: 500,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({
          success: false,
          error: 'Failed to collect device',
          message: error.message,
          correlationId
        })
      };
    }
  }
});
