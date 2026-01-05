/**
 * GET /api/models
 * Public endpoint - List all device models
 */
const { app } = require('@azure/functions');
const { getAllModels } = require('../services/deviceService');
const { getCorrelationId, correlationHeaders, createCorrelatedLogger } = require('../middleware/correlation');
const { trackRequest, trackException } = require('../services/metricsService');

app.http('getModels', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'models',
  handler: async (request, context) => {
    const correlationId = getCorrelationId(request);
    const log = createCorrelatedLogger(context, correlationId);
    const startTime = Date.now();
    
    log('info', 'Processing GET /api/models request');

    try {
      const models = await getAllModels();

      trackRequest('getModels', 200, Date.now() - startTime, true, correlationId);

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
      log('error', 'Error fetching models', { error: error.message });
      trackException(error, correlationId);
      trackRequest('getModels', 500, Date.now() - startTime, false, correlationId);

      return {
        status: 500,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({
          success: false,
          error: 'Failed to fetch device models',
          message: error.message,
          correlationId
        })
      };
    }
  }
});
