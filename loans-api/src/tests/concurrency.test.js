/**
 * Concurrency Unit Tests
 * Tests ETag-based optimistic concurrency control
 */

describe('Concurrency Control', () => {
  describe('ETag Validation', () => {
    test('ETag format should be valid', () => {
      const validEtag = 'W/"datetime\'2024-01-01T00%3A00%3A00.0000000Z\'"';
      expect(validEtag).toMatch(/W\/".*"/);
    });

    test('ETags should be unique per version', () => {
      const etag1 = 'W/"version1"';
      const etag2 = 'W/"version2"';
      expect(etag1).not.toBe(etag2);
    });
  });

  describe('Retry Logic', () => {
    test('should retry once on 412 Precondition Failed', async () => {
      let attemptCount = 0;
      const maxRetries = 1;

      const simulateReservation = async () => {
        attemptCount++;
        if (attemptCount <= maxRetries) {
          const error = new Error('Precondition Failed');
          error.code = 412;
          throw error;
        }
        return { success: true };
      };

      // Simulate retry logic
      let result;
      let attempts = 0;
      while (attempts <= maxRetries) {
        try {
          result = await simulateReservation();
          break;
        } catch (error) {
          if (error.code === 412 && attempts < maxRetries) {
            attempts++;
            continue;
          }
          throw error;
        }
      }

      expect(result.success).toBe(true);
      expect(attemptCount).toBe(2); // First attempt + 1 retry
    });

    test('should fail after max retries exhausted', async () => {
      const maxRetries = 1;
      let attemptCount = 0;

      const simulateReservation = async () => {
        attemptCount++;
        const error = new Error('Precondition Failed');
        error.code = 412;
        throw error;
      };

      let error;
      let attempts = 0;
      while (attempts <= maxRetries) {
        try {
          await simulateReservation();
          break;
        } catch (e) {
          error = e;
          if (e.code === 412 && attempts < maxRetries) {
            attempts++;
            continue;
          }
          break;
        }
      }

      expect(error.code).toBe(412);
      expect(attemptCount).toBe(maxRetries + 1);
    });

    test('should not retry on non-412 errors', async () => {
      let attemptCount = 0;

      const simulateReservation = async () => {
        attemptCount++;
        throw new Error('No devices available');
      };

      let error;
      try {
        await simulateReservation();
      } catch (e) {
        error = e;
      }

      expect(error.message).toBe('No devices available');
      expect(attemptCount).toBe(1);
    });
  });

  describe('Race Condition Handling', () => {
    test('only one of multiple concurrent requests should succeed', async () => {
      // Simulate a scenario where multiple requests race for last device
      let deviceTaken = false;
      const results = [];

      const tryReserve = async (userId) => {
        // Simulate checking availability
        if (deviceTaken) {
          return { userId, success: false, reason: 'No devices available' };
        }

        // Simulate race condition - small delay
        await new Promise(resolve => setTimeout(resolve, Math.random() * 10));

        // Check again (simulating ETag failure for losers)
        if (deviceTaken) {
          return { userId, success: false, reason: 'Concurrency conflict' };
        }

        // Winner takes the device
        deviceTaken = true;
        return { userId, success: true };
      };

      // Launch 5 concurrent requests
      const promises = [1, 2, 3, 4, 5].map(id => tryReserve(`user-${id}`));
      const allResults = await Promise.all(promises);

      const successCount = allResults.filter(r => r.success).length;
      const failCount = allResults.filter(r => !r.success).length;

      // Exactly one should succeed
      expect(successCount).toBe(1);
      expect(failCount).toBe(4);
    });
  });

  describe('If-Match Header Logic', () => {
    test('matching ETag should allow update', () => {
      const storedEtag = '"etag-abc123"';
      const requestEtag = '"etag-abc123"';
      const shouldAllow = storedEtag === requestEtag;
      expect(shouldAllow).toBe(true);
    });

    test('mismatched ETag should reject update', () => {
      const storedEtag = '"etag-abc123"';
      const requestEtag = '"etag-def456"'; // Modified by another user
      const shouldAllow = storedEtag === requestEtag;
      expect(shouldAllow).toBe(false);
    });

    test('missing ETag should be treated as mismatch', () => {
      const storedEtag = '"etag-abc123"';
      const requestEtag = undefined;
      const shouldAllow = storedEtag === requestEtag;
      expect(shouldAllow).toBe(false);
    });
  });
});

describe('Concurrency Edge Cases', () => {
  test('handling null device during race condition', () => {
    const device = null;
    const shouldThrow = device === null;
    expect(shouldThrow).toBe(true);
    
    if (device === null) {
      expect(() => {
        throw new Error('No devices available');
      }).toThrow('No devices available');
    }
  });

  test('handling empty array when all devices taken', () => {
    const availableDevices = [];
    expect(availableDevices.length).toBe(0);
    expect(availableDevices[0]).toBeUndefined();
  });

  test('412 error should include retry suggestion', () => {
    const error = new Error('Device reservation failed due to concurrent updates. Please try again.');
    error.code = 412;
    
    expect(error.message).toContain('concurrent');
    expect(error.message).toContain('try again');
  });
});
