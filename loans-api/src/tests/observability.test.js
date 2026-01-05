/**
 * Observability Tests
 * Tests correlation IDs, structured logging, and metrics tracking
 */

const { getCorrelationId, correlationHeaders, createCorrelatedLogger } = require('../middleware/correlation');
const { trackMetric, trackEvent, trackRequest, trackException } = require('../services/metricsService');

describe('Correlation Middleware', () => {
  describe('getCorrelationId', () => {
    it('should extract x-correlation-id header if present', () => {
      const request = {
        headers: {
          get: (name) => name === 'x-correlation-id' ? 'test-correlation-123' : null
        }
      };
      
      const correlationId = getCorrelationId(request);
      expect(correlationId).toBe('test-correlation-123');
    });

    it('should generate a new UUID if header not present', () => {
      const request = {
        headers: {
          get: () => null
        }
      };
      
      const correlationId = getCorrelationId(request);
      expect(correlationId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });

    it('should generate different UUIDs for different requests', () => {
      const request = {
        headers: {
          get: () => null
        }
      };
      
      const correlationId1 = getCorrelationId(request);
      const correlationId2 = getCorrelationId(request);
      expect(correlationId1).not.toBe(correlationId2);
    });
  });

  describe('correlationHeaders', () => {
    it('should return headers with correlation ID and content type', () => {
      const headers = correlationHeaders('test-123');
      
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['x-correlation-id']).toBe('test-123');
    });
  });

  describe('createCorrelatedLogger', () => {
    it('should create a logger that logs structured JSON', () => {
      const logs = [];
      const mockContext = {
        log: (msg) => logs.push(msg)
      };
      
      const log = createCorrelatedLogger(mockContext, 'test-correlation-456');
      log('info', 'Test message', { extra: 'data' });
      
      expect(logs.length).toBe(1);
      const parsed = JSON.parse(logs[0]);
      
      expect(parsed.level).toBe('INFO');
      expect(parsed.message).toBe('Test message');
      expect(parsed.correlationId).toBe('test-correlation-456');
      expect(parsed.extra).toBe('data');
      expect(parsed.timestamp).toBeDefined();
    });

    it('should handle different log levels', () => {
      const logs = [];
      const mockContext = {
        log: (msg) => logs.push(msg)
      };
      
      const log = createCorrelatedLogger(mockContext, 'test-123');
      
      log('error', 'Error message');
      log('warn', 'Warning message');
      log('debug', 'Debug message');
      
      const levels = logs.map(l => JSON.parse(l).level);
      expect(levels).toEqual(['ERROR', 'WARN', 'DEBUG']);
    });
  });
});

describe('Metrics Service', () => {
  // Note: These tests verify the functions don't throw errors
  // In production, they would send to Application Insights
  
  describe('trackMetric', () => {
    it('should not throw when called', () => {
      expect(() => {
        trackMetric('TestMetric', 42, { dimension: 'value' });
      }).not.toThrow();
    });
  });

  describe('trackEvent', () => {
    it('should not throw when called', () => {
      expect(() => {
        trackEvent('TestEvent', { property: 'value' });
      }).not.toThrow();
    });
  });

  describe('trackRequest', () => {
    it('should not throw when called', () => {
      expect(() => {
        trackRequest('reserve', 200, 150, true, 'test-correlation');
      }).not.toThrow();
    });
  });

  describe('trackException', () => {
    it('should not throw when called with Error', () => {
      expect(() => {
        trackException(new Error('Test error'), 'test-correlation');
      }).not.toThrow();
    });
  });
});

describe('Correlation ID Format', () => {
  it('should be a valid UUID v4', () => {
    const request = {
      headers: {
        get: () => null
      }
    };
    
    const correlationId = getCorrelationId(request);
    
    // UUID v4 format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
    // where y is 8, 9, a, or b
    const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(correlationId).toMatch(uuidV4Regex);
  });
});
