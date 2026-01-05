/**
 * Metrics Service
 * Tracks custom metrics for Application Insights
 * Falls back to console logging when App Insights is not configured
 */

let appInsights = null;
let client = null;

// Try to initialize Application Insights if configured
const connectionString = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING || 
                         process.env.APPINSIGHTS_INSTRUMENTATIONKEY;

if (connectionString) {
  try {
    appInsights = require('applicationinsights');
    appInsights.setup(connectionString)
      .setAutoCollectRequests(true)
      .setAutoCollectPerformance(true)
      .setAutoCollectExceptions(true)
      .setAutoCollectDependencies(true)
      .setAutoCollectConsole(true)
      .setUseDiskRetryCaching(true)
      .start();
    
    client = appInsights.defaultClient;
    console.log('Application Insights initialized');
  } catch (error) {
    console.log('Application Insights not available, using mock metrics');
  }
}

/**
 * Track a custom metric
 * @param {string} name - Metric name
 * @param {number} value - Metric value
 * @param {Object} properties - Additional properties
 */
function trackMetric(name, value, properties = {}) {
  if (client) {
    client.trackMetric({
      name,
      value,
      properties
    });
  } else {
    console.log(JSON.stringify({
      type: 'METRIC',
      timestamp: new Date().toISOString(),
      name,
      value,
      properties
    }));
  }
}

/**
 * Track a custom event
 * @param {string} name - Event name
 * @param {Object} properties - Event properties
 * @param {Object} measurements - Numeric measurements
 */
function trackEvent(name, properties = {}, measurements = {}) {
  if (client) {
    client.trackEvent({
      name,
      properties,
      measurements
    });
  } else {
    console.log(JSON.stringify({
      type: 'EVENT',
      timestamp: new Date().toISOString(),
      name,
      properties,
      measurements
    }));
  }
}

/**
 * Track request duration
 * @param {string} name - Request name
 * @param {number} durationMs - Duration in milliseconds
 * @param {boolean} success - Whether request was successful
 * @param {number} statusCode - HTTP status code
 * @param {Object} properties - Additional properties
 */
function trackRequest(name, durationMs, success, statusCode, properties = {}) {
  if (client) {
    client.trackRequest({
      name,
      duration: durationMs,
      resultCode: statusCode.toString(),
      success,
      properties
    });
  } else {
    console.log(JSON.stringify({
      type: 'REQUEST',
      timestamp: new Date().toISOString(),
      name,
      durationMs,
      success,
      statusCode,
      properties
    }));
  }
}

/**
 * Track an exception
 * @param {Error} error - The error object
 * @param {Object} properties - Additional properties
 */
function trackException(error, properties = {}) {
  if (client) {
    client.trackException({
      exception: error,
      properties
    });
  } else {
    console.log(JSON.stringify({
      type: 'EXCEPTION',
      timestamp: new Date().toISOString(),
      error: error.message,
      stack: error.stack,
      properties
    }));
  }
}

/**
 * Flush all pending telemetry
 */
function flush() {
  if (client) {
    client.flush();
  }
}

module.exports = {
  trackMetric,
  trackEvent,
  trackRequest,
  trackException,
  flush,
  isConfigured: !!client
};
