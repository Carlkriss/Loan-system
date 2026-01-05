/**
 * Correlation ID Middleware
 * Ensures every request has a correlation ID for tracing
 */
const { v4: uuidv4 } = require('uuid');

// Header name for correlation ID
const CORRELATION_HEADER = 'x-correlation-id';

/**
 * Get or generate correlation ID from request
 * @param {Object} request - Azure Functions request
 * @returns {string} Correlation ID
 */
function getCorrelationId(request) {
  // Check for existing correlation ID in headers
  const existingId = request.headers.get(CORRELATION_HEADER) || 
                     request.headers.get('X-Correlation-ID') ||
                     request.headers.get('x-request-id');
  
  if (existingId) {
    return existingId;
  }
  
  // Generate new UUID if not present
  return uuidv4();
}

/**
 * Create response headers with correlation ID
 * @param {string} correlationId - The correlation ID
 * @returns {Object} Headers object
 */
function correlationHeaders(correlationId) {
  return {
    [CORRELATION_HEADER]: correlationId,
    'Content-Type': 'application/json'
  };
}

/**
 * Create a logger that includes correlation ID in all messages
 * @param {Object} context - Azure Functions context
 * @param {string} correlationId - Correlation ID
 * @returns {Function} Logger function that accepts (level, message, data)
 */
function createCorrelatedLogger(context, correlationId) {
  const formatMessage = (level, message, data = {}) => {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      level: level.toUpperCase(),
      correlationId,
      message,
      ...data
    });
  };

  // Return a function that can be called as log(level, message, data)
  const logger = (level, message, data = {}) => {
    context.log(formatMessage(level, message, data));
  };

  // Also attach convenience methods
  logger.info = (message, data) => logger('info', message, data);
  logger.warn = (message, data) => logger('warn', message, data);
  logger.error = (message, data) => logger('error', message, data);
  logger.debug = (message, data) => logger('debug', message, data);

  return logger;
}

/**
 * Middleware wrapper that adds correlation ID to request handling
 * @param {Function} handler - The request handler function
 * @returns {Function} Wrapped handler with correlation support
 */
function withCorrelation(handler) {
  return async (request, context) => {
    const correlationId = getCorrelationId(request);
    const startTime = Date.now();
    const logger = createCorrelatedLogger(context, correlationId);
    
    // Get route info
    const method = request.method;
    const url = new URL(request.url);
    const route = url.pathname;
    
    // Log request start
    logger.requestStart(method, route);
    
    try {
      // Call the actual handler with enhanced context
      const enhancedContext = {
        ...context,
        correlationId,
        logger
      };
      
      const response = await handler(request, enhancedContext);
      
      // Add correlation ID to response headers
      const durationMs = Date.now() - startTime;
      const statusCode = response.status || 200;
      
      logger.requestEnd(method, route, statusCode, durationMs);
      
      // Merge correlation headers with existing headers
      return {
        ...response,
        headers: {
          ...correlationHeaders(correlationId),
          ...(response.headers || {})
        }
      };
    } catch (error) {
      const durationMs = Date.now() - startTime;
      logger.error('Unhandled error', { 
        error: error.message, 
        stack: error.stack,
        durationMs 
      });
      
      return {
        status: 500,
        headers: correlationHeaders(correlationId),
        body: JSON.stringify({
          success: false,
          error: 'Internal server error',
          correlationId
        })
      };
    }
  };
}

module.exports = {
  getCorrelationId,
  correlationHeaders,
  createCorrelatedLogger,
  withCorrelation,
  CORRELATION_HEADER
};
