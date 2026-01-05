/**
 * POST /api/reserve
 * Reserve a device - Student only
 */
const { app } = require('@azure/functions');
const { reserveDevice } = require('../services/loanService');
const { requireAuth, authErrorResponse } = require('../middleware/auth');
const { notifyReservationConfirmed } = require('../services/notificationService');
const { getCorrelationId, correlationHeaders, createCorrelatedLogger } = require('../middleware/correlation');
const { trackReservation, trackConcurrencyConflict, trackRequest, trackException } = require('../services/metricsService');

app.http('reserve', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'reserve',
  handler: async (request, context) => {
    const correlationId = getCorrelationId(request);
    const log = createCorrelatedLogger(context, correlationId);
    const startTime = Date.now();
    
    log('info', 'Processing reserve request', { endpoint: '/api/reserve' });

    // Authentication & Authorization - Student only
    const auth = await requireAuth(request, ['student']);
    if (!auth.success) {
      log('warn', 'Auth failed', { error: auth.error });
      trackRequest('reserve', auth.statusCode, Date.now() - startTime, false, correlationId);
      return {
        ...authErrorResponse(auth.statusCode, auth.error),
        headers: correlationHeaders(correlationId)
      };
    }

    try {
      const body = await request.json();
      const { modelId } = body;

      // Validate input
      if (!modelId) {
        log('warn', 'Missing modelId');
        trackRequest('reserve', 400, Date.now() - startTime, false, correlationId);
        return {
          status: 400,
          headers: correlationHeaders(correlationId),
          body: JSON.stringify({
            success: false,
            error: 'Missing required field: modelId',
            correlationId
          })
        };
      }

      // Use authenticated user info
      const userId = auth.user.sub;
      const userEmail = auth.user.email;

      log('info', 'Reserving device', { modelId, userId });

      // Reserve device
      const result = await reserveDevice(modelId, userId, userEmail);

      // Track successful reservation
      trackReservation(modelId, result.loanId, correlationId);
      trackRequest('reserve', 201, Date.now() - startTime, true, correlationId);

      log('info', 'Reservation successful', { loanId: result.loanId, instanceId: result.instanceId });

      // Send confirmation email (async, don't block response)
      notifyReservationConfirmed(result, context).catch(err => 
        log('error', 'Notification failed', { error: err.message })
      );

      return {
        status: 201,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({ ...result, correlationId })
      };

    } catch (error) {
      log('error', 'Error reserving device', { error: error.message });
      trackException(error, correlationId);

      // Handle specific error cases
      if (error.message.includes('No devices available')) {
        trackRequest('reserve', 404, Date.now() - startTime, false, correlationId);
        return {
          status: 404,
          headers: correlationHeaders(correlationId),
          body: JSON.stringify({
            success: false,
            error: 'No devices available',
            message: error.message,
            correlationId
          })
        };
      }

      if (error.message.includes('concurrent updates')) {
        trackConcurrencyConflict('reserve', correlationId);
        trackRequest('reserve', 409, Date.now() - startTime, false, correlationId);
        return {
          status: 409,
          headers: correlationHeaders(correlationId),
          body: JSON.stringify({
            success: false,
            error: 'Concurrency conflict',
            message: error.message,
            correlationId
          })
        };
      }

      trackRequest('reserve', 500, Date.now() - startTime, false, correlationId);
      return {
        status: 500,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({
          success: false,
          error: 'Failed to reserve device',
          message: error.message,
          correlationId
        })
      };
    }
  }
});
