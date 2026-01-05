/**
 * GET /health
 * Health check endpoint - Returns OK if process is running
 */
const { app } = require('@azure/functions');
const { getCorrelationId, correlationHeaders } = require('../middleware/correlation');

app.http('health', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'health',
  handler: async (request, context) => {
    const correlationId = getCorrelationId(request);
    
    context.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'INFO',
      correlationId,
      message: 'Health check',
      endpoint: '/health'
    }));

    return {
      status: 200,
      headers: correlationHeaders(correlationId),
      body: JSON.stringify({
        status: 'healthy',
        service: 'devices-api',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        correlationId
      })
    };
  }
});
