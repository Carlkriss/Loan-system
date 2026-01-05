/**
 * Status Transition Tests
 * Tests valid and invalid status transitions for device instances and loans
 */

describe('Status Transition Logic', () => {
  // Valid status transitions for DeviceInstances
  const validDeviceTransitions = {
    'available': ['reserved'],
    'reserved': ['loaned', 'available'], // available = reservation cancelled
    'loaned': ['available']  // available = returned
  };

  // Valid status transitions for Loans
  const validLoanTransitions = {
    'reserved': ['collected', 'cancelled'],
    'collected': ['returned'],
    'returned': [], // terminal state
    'cancelled': []  // terminal state
  };

  describe('Device Instance Status Transitions', () => {
    test('available device can be reserved', () => {
      const currentStatus = 'available';
      const targetStatus = 'reserved';
      const allowed = validDeviceTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(true);
    });

    test('reserved device can be loaned (collected)', () => {
      const currentStatus = 'reserved';
      const targetStatus = 'loaned';
      const allowed = validDeviceTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(true);
    });

    test('loaned device can be returned to available', () => {
      const currentStatus = 'loaned';
      const targetStatus = 'available';
      const allowed = validDeviceTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(true);
    });

    test('available device cannot be directly loaned', () => {
      const currentStatus = 'available';
      const targetStatus = 'loaned';
      const allowed = validDeviceTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(false);
    });

    test('loaned device cannot be reserved', () => {
      const currentStatus = 'loaned';
      const targetStatus = 'reserved';
      const allowed = validDeviceTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(false);
    });

    test('reserved device can be cancelled (returned to available)', () => {
      const currentStatus = 'reserved';
      const targetStatus = 'available';
      const allowed = validDeviceTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(true);
    });
  });

  describe('Loan Status Transitions', () => {
    test('reserved loan can be collected', () => {
      const currentStatus = 'reserved';
      const targetStatus = 'collected';
      const allowed = validLoanTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(true);
    });

    test('collected loan can be returned', () => {
      const currentStatus = 'collected';
      const targetStatus = 'returned';
      const allowed = validLoanTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(true);
    });

    test('reserved loan cannot be directly returned', () => {
      const currentStatus = 'reserved';
      const targetStatus = 'returned';
      const allowed = validLoanTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(false);
    });

    test('collected loan cannot be reserved again', () => {
      const currentStatus = 'collected';
      const targetStatus = 'reserved';
      const allowed = validLoanTransitions[currentStatus]?.includes(targetStatus);
      expect(allowed).toBe(false);
    });

    test('returned loan is terminal state', () => {
      const currentStatus = 'returned';
      const allowedTransitions = validLoanTransitions[currentStatus];
      expect(allowedTransitions).toEqual([]);
    });

    test('cancelled loan is terminal state', () => {
      const currentStatus = 'cancelled';
      const allowedTransitions = validLoanTransitions[currentStatus];
      expect(allowedTransitions).toEqual([]);
    });
  });

  describe('Full Lifecycle', () => {
    test('complete happy path: available → reserved → loaned → available', () => {
      const lifecycle = ['available', 'reserved', 'loaned', 'available'];
      
      for (let i = 0; i < lifecycle.length - 1; i++) {
        const current = lifecycle[i];
        const next = lifecycle[i + 1];
        const allowed = validDeviceTransitions[current]?.includes(next);
        expect(allowed).toBe(true);
      }
    });

    test('loan lifecycle: reserved → collected → returned', () => {
      const lifecycle = ['reserved', 'collected', 'returned'];
      
      for (let i = 0; i < lifecycle.length - 1; i++) {
        const current = lifecycle[i];
        const next = lifecycle[i + 1];
        const allowed = validLoanTransitions[current]?.includes(next);
        expect(allowed).toBe(true);
      }
    });
  });
});

describe('Validation Helper Functions', () => {
  // Simulate validation functions
  function canReserve(deviceStatus) {
    return deviceStatus === 'available';
  }

  function canCollect(loanStatus) {
    return loanStatus === 'reserved';
  }

  function canReturn(loanStatus) {
    return loanStatus === 'collected';
  }

  describe('canReserve', () => {
    test('returns true for available device', () => {
      expect(canReserve('available')).toBe(true);
    });

    test('returns false for reserved device', () => {
      expect(canReserve('reserved')).toBe(false);
    });

    test('returns false for loaned device', () => {
      expect(canReserve('loaned')).toBe(false);
    });
  });

  describe('canCollect', () => {
    test('returns true for reserved loan', () => {
      expect(canCollect('reserved')).toBe(true);
    });

    test('returns false for collected loan', () => {
      expect(canCollect('collected')).toBe(false);
    });

    test('returns false for returned loan', () => {
      expect(canCollect('returned')).toBe(false);
    });
  });

  describe('canReturn', () => {
    test('returns true for collected loan', () => {
      expect(canReturn('collected')).toBe(true);
    });

    test('returns false for reserved loan', () => {
      expect(canReturn('reserved')).toBe(false);
    });

    test('returns false for returned loan', () => {
      expect(canReturn('returned')).toBe(false);
    });
  });
});
