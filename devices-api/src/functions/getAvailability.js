/**
 * GET /api/models/availability
 * Protected endpoint - List device models with availability counts
 * Requires authentication (any role)
 */
const { app } = require('@azure/functions');
const { getModelsWithAvailability } = require('../services/deviceService');
const { requireAuth, authErrorResponse } = require('../middleware/auth');
const { getCorrelationId, correlationHeaders, createCorrelatedLogger } = require('../middleware/correlation');
const { trackRequest, trackException } = require('../services/metricsService');

app.http('getAvailability', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'models/availability',
  handler: async (request, context) => {
    const correlationId = getCorrelationId(request);
    const log = createCorrelatedLogger(context, correlationId);
    const startTime = Date.now();
    
    log('info', 'Processing GET /api/models/availability request');

    // Authentication required - any authenticated user
    const auth = await requireAuth(request);
    if (!auth.success) {
      log('warn', 'Auth failed', { error: auth.error });
      trackRequest('getAvailability', auth.statusCode, Date.now() - startTime, false, correlationId);
      return {
        ...authErrorResponse(auth.statusCode, auth.error),
        headers: correlationHeaders(correlationId)
      };
    }

    try {
      const models = await getModelsWithAvailability();

      trackRequest('getAvailability', 200, Date.now() - startTime, true, correlationId);

      return {
        status: 200,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({
          success: true,
          count: models.length,
          data: models,
          correlationId
        })
      };
    } catch (error) {
      log('error', 'Error fetching availability', { error: error.message });
      trackException(error, correlationId);
      trackRequest('getAvailability', 500, Date.now() - startTime, false, correlationId);

      return {
        status: 500,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({
          success: false,
          error: 'Failed to fetch device availability',
          message: error.message,
          correlationId
        })
      };
    }
  }
});
