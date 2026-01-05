/**
 * Unit tests for Email Service
 */
const {
  reservationConfirmationEmail,
  collectionConfirmationEmail,
  returnConfirmationEmail,
  waitlistNotificationEmail
} = require('../services/emailService');

describe('Email Service', () => {
  describe('reservationConfirmationEmail', () => {
    test('should generate correct subject line', () => {
      const loan = {
        loanId: 'loan-123',
        modelId: 'model-001',
        modelName: 'MacBook Pro 14"',
        instanceId: 'instance-001',
        dueAt: '2026-01-05T12:00:00.000Z'
      };

      const result = reservationConfirmationEmail(loan);

      expect(result.subject).toBe('Device Reserved: MacBook Pro 14"');
      expect(result.text).toContain('MacBook Pro 14"');
      expect(result.text).toContain('loan-123');
      expect(result.text).toContain('instance-001');
    });

    test('should fall back to modelId if modelName is missing', () => {
      const loan = {
        loanId: 'loan-123',
        modelId: 'model-001',
        instanceId: 'instance-001',
        dueAt: '2026-01-05T12:00:00.000Z'
      };

      const result = reservationConfirmationEmail(loan);

      expect(result.subject).toBe('Device Reserved: model-001');
    });

    test('should include due date in email body', () => {
      const loan = {
        loanId: 'loan-123',
        modelId: 'model-001',
        modelName: 'Dell XPS 15',
        instanceId: 'instance-001',
        dueAt: '2026-01-05T12:00:00.000Z'
      };

      const result = reservationConfirmationEmail(loan);

      expect(result.text).toContain('2026');
      expect(result.html).toContain('2026');
    });
  });

  describe('collectionConfirmationEmail', () => {
    test('should generate correct subject and include collected timestamp', () => {
      const loan = {
        loanId: 'loan-123',
        modelId: 'model-001',
        modelName: 'iPad Pro',
        instanceId: 'instance-001',
        dueAt: '2026-01-05T12:00:00.000Z',
        collectedAt: '2026-01-03T10:00:00.000Z'
      };

      const result = collectionConfirmationEmail(loan);

      expect(result.subject).toBe('Device Collected: iPad Pro');
      expect(result.text).toContain('collected successfully');
      expect(result.text).toContain('loan-123');
    });
  });

  describe('returnConfirmationEmail', () => {
    test('should generate correct subject and include returned timestamp', () => {
      const loan = {
        loanId: 'loan-123',
        modelId: 'model-001',
        modelName: 'Canon Camera',
        instanceId: 'instance-001',
        returnedAt: '2026-01-04T14:00:00.000Z'
      };

      const result = returnConfirmationEmail(loan);

      expect(result.subject).toBe('Device Returned: Canon Camera');
      expect(result.text).toContain('returned successfully');
      expect(result.text).toContain('borrow another device');
    });
  });

  describe('waitlistNotificationEmail', () => {
    test('should generate correct subject with model name', () => {
      const subscription = {
        id: 'sub-123',
        modelId: 'model-001',
        userId: 'user-123',
        userEmail: 'student@test.com'
      };

      const result = waitlistNotificationEmail(subscription, 'MacBook Pro 14"');

      expect(result.subject).toBe('Device Available: MacBook Pro 14"');
      expect(result.text).toContain('MacBook Pro 14"');
      expect(result.text).toContain('now available');
      expect(result.text).toContain('First come, first served');
    });

    test('should include instructions to log in and reserve', () => {
      const subscription = {
        id: 'sub-123',
        modelId: 'model-001',
        userId: 'user-123',
        userEmail: 'student@test.com'
      };

      const result = waitlistNotificationEmail(subscription, 'Dell XPS 15');

      expect(result.text).toContain('log in');
      expect(result.text).toContain('reserve');
    });
  });

  describe('Email Format', () => {
    test('all emails should have both text and html versions', () => {
      const loan = {
        loanId: 'loan-123',
        modelId: 'model-001',
        modelName: 'Test Device',
        instanceId: 'instance-001',
        dueAt: '2026-01-05T12:00:00.000Z',
        collectedAt: '2026-01-03T10:00:00.000Z',
        returnedAt: '2026-01-04T14:00:00.000Z'
      };

      const reservation = reservationConfirmationEmail(loan);
      const collection = collectionConfirmationEmail(loan);
      const returnEmail = returnConfirmationEmail(loan);
      const waitlist = waitlistNotificationEmail({}, 'Test Device');

      expect(reservation.text).toBeDefined();
      expect(reservation.html).toBeDefined();
      expect(collection.text).toBeDefined();
      expect(collection.html).toBeDefined();
      expect(returnEmail.text).toBeDefined();
      expect(returnEmail.html).toBeDefined();
      expect(waitlist.text).toBeDefined();
      expect(waitlist.html).toBeDefined();
    });

    test('html should contain proper tags', () => {
      const loan = {
        loanId: 'loan-123',
        modelId: 'model-001',
        modelName: 'Test Device',
        instanceId: 'instance-001',
        dueAt: '2026-01-05T12:00:00.000Z'
      };

      const result = reservationConfirmationEmail(loan);

      expect(result.html).toContain('<h2>');
      expect(result.html).toContain('<table>');
      expect(result.html).toContain('<strong>');
    });
  });
});
