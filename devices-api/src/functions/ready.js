/**
 * GET /ready
 * Readiness check endpoint - Checks Cosmos DB connection
 */
const { app } = require('@azure/functions');
const { checkConnection } = require('../config/cosmosClient');
const { getCorrelationId, correlationHeaders } = require('../middleware/correlation');

app.http('ready', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'ready',
  handler: async (request, context) => {
    const correlationId = getCorrelationId(request);
    const startTime = Date.now();
    
    context.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'INFO',
      correlationId,
      message: 'Readiness check started',
      endpoint: '/ready'
    }));

    try {
      const connectionStatus = await checkConnection();
      const durationMs = Date.now() - startTime;

      if (connectionStatus.healthy) {
        context.log(JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'INFO',
          correlationId,
          message: 'Readiness check passed',
          durationMs
        }));

        return {
          status: 200,
          headers: correlationHeaders(correlationId),
          body: JSON.stringify({
            status: 'ready',
            service: 'devices-api',
            timestamp: new Date().toISOString(),
            correlationId,
            checks: {
              cosmosDb: 'connected'
            }
          })
        };
      } else {
        context.log(JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          correlationId,
          message: 'Readiness check failed - Cosmos DB not connected',
          durationMs,
          error: connectionStatus.error
        }));

        return {
          status: 503,
          headers: correlationHeaders(correlationId),
          body: JSON.stringify({
            status: 'not ready',
            service: 'devices-api',
            timestamp: new Date().toISOString(),
            correlationId,
            checks: {
              cosmosDb: 'disconnected',
              error: connectionStatus.error
            }
          })
        };
      }
    } catch (error) {
      context.log(JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'ERROR',
        correlationId,
        message: 'Readiness check exception',
        error: error.message
      }));

      return {
        status: 503,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({
          status: 'not ready',
          service: 'devices-api',
          timestamp: new Date().toISOString(),
          correlationId,
          error: error.message
        })
      };
    }
  }
});
          timestamp: new Date().toISOString(),
          error: error.message
        })
      };
    }
  }
});
