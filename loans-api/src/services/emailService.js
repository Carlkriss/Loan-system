/**
 * Email Service
 * Handles sending notification emails
 * Supports mock mode (console logging) and SendGrid integration
 */

const USE_SENDGRID = process.env.SENDGRID_API_KEY && 
                     !process.env.SENDGRID_API_KEY.includes('your-') &&
                     process.env.SENDGRID_API_KEY.length > 10;

/**
 * Send an email (mock or real based on configuration)
 * @param {Object} options - Email options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.text - Plain text body
 * @param {string} options.html - HTML body (optional)
 * @param {Object} context - Azure Functions context for logging
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
async function sendEmail({ to, subject, text, html }, context) {
  const log = context?.log || console.log;
  const error = context?.error || console.error;

  if (USE_SENDGRID) {
    return sendWithSendGrid({ to, subject, text, html }, { log, error });
  } else {
    return sendMockEmail({ to, subject, text, html }, { log });
  }
}

/**
 * Mock email sender - logs to console
 */
async function sendMockEmail({ to, subject, text, html }, { log }) {
  const timestamp = new Date().toISOString();
  const messageId = `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  log('═'.repeat(60));
  log('📧 MOCK EMAIL SENT');
  log('─'.repeat(60));
  log(`To:      ${to}`);
  log(`Subject: ${subject}`);
  log(`Time:    ${timestamp}`);
  log(`ID:      ${messageId}`);
  log('─'.repeat(60));
  log('Body:');
  log(text);
  log('═'.repeat(60));

  return {
    success: true,
    messageId,
    mock: true
  };
}

/**
 * SendGrid email sender
 */
async function sendWithSendGrid({ to, subject, text, html }, { log, error }) {
  try {
    // Dynamic import to avoid issues when SendGrid isn't installed
    const sgMail = require('@sendgrid/mail');
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);

    const msg = {
      to,
      from: process.env.SENDGRID_FROM_EMAIL || 'noreply@campusloan.edu',
      subject,
      text,
      html: html || text
    };

    const response = await sgMail.send(msg);
    const messageId = response[0]?.headers?.['x-message-id'] || `sg-${Date.now()}`;

    log(`📧 Email sent via SendGrid to ${to} (ID: ${messageId})`);

    return {
      success: true,
      messageId,
      mock: false
    };
  } catch (err) {
    error('SendGrid error:', err.message);
    
    // Don't fail the transaction, just log the error
    return {
      success: false,
      error: err.message,
      mock: false
    };
  }
}

// ============ Email Templates ============

/**
 * Generate reservation confirmation email
 */
function reservationConfirmationEmail(loan) {
  const dueDate = new Date(loan.dueAt).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return {
    subject: `Device Reserved: ${loan.modelName || loan.modelId}`,
    text: `
Your device reservation has been confirmed!

Device: ${loan.modelName || loan.modelId}
Device ID: ${loan.instanceId}
Reservation ID: ${loan.loanId}

Please collect your device from the IT desk before: ${dueDate}

If you don't collect the device by the due date, your reservation will be cancelled automatically.

Thank you for using the Campus Device Loan System.
    `.trim(),
    html: `
<h2>Your device reservation has been confirmed!</h2>
<table>
  <tr><td><strong>Device:</strong></td><td>${loan.modelName || loan.modelId}</td></tr>
  <tr><td><strong>Device ID:</strong></td><td>${loan.instanceId}</td></tr>
  <tr><td><strong>Reservation ID:</strong></td><td>${loan.loanId}</td></tr>
</table>
<p>Please collect your device from the IT desk before: <strong>${dueDate}</strong></p>
<p>If you don't collect the device by the due date, your reservation will be cancelled automatically.</p>
<p>Thank you for using the Campus Device Loan System.</p>
    `.trim()
  };
}

/**
 * Generate collection confirmation email
 */
function collectionConfirmationEmail(loan) {
  const dueDate = new Date(loan.dueAt).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return {
    subject: `Device Collected: ${loan.modelName || loan.modelId}`,
    text: `
Your device has been collected successfully!

Device: ${loan.modelName || loan.modelId}
Device ID: ${loan.instanceId}
Loan ID: ${loan.loanId}
Collected At: ${new Date(loan.collectedAt).toLocaleString()}

Please return the device by: ${dueDate}

Late returns may affect your ability to borrow devices in the future.

Thank you for using the Campus Device Loan System.
    `.trim(),
    html: `
<h2>Your device has been collected successfully!</h2>
<table>
  <tr><td><strong>Device:</strong></td><td>${loan.modelName || loan.modelId}</td></tr>
  <tr><td><strong>Device ID:</strong></td><td>${loan.instanceId}</td></tr>
  <tr><td><strong>Loan ID:</strong></td><td>${loan.loanId}</td></tr>
  <tr><td><strong>Collected At:</strong></td><td>${new Date(loan.collectedAt).toLocaleString()}</td></tr>
</table>
<p>Please return the device by: <strong>${dueDate}</strong></p>
<p>Late returns may affect your ability to borrow devices in the future.</p>
<p>Thank you for using the Campus Device Loan System.</p>
    `.trim()
  };
}

/**
 * Generate return confirmation email
 */
function returnConfirmationEmail(loan) {
  return {
    subject: `Device Returned: ${loan.modelName || loan.modelId}`,
    text: `
Your device has been returned successfully!

Device: ${loan.modelName || loan.modelId}
Device ID: ${loan.instanceId}
Loan ID: ${loan.loanId}
Returned At: ${new Date(loan.returnedAt).toLocaleString()}

Thank you for returning the device. You can now borrow another device if needed.

Thank you for using the Campus Device Loan System.
    `.trim(),
    html: `
<h2>Your device has been returned successfully!</h2>
<table>
  <tr><td><strong>Device:</strong></td><td>${loan.modelName || loan.modelId}</td></tr>
  <tr><td><strong>Device ID:</strong></td><td>${loan.instanceId}</td></tr>
  <tr><td><strong>Loan ID:</strong></td><td>${loan.loanId}</td></tr>
  <tr><td><strong>Returned At:</strong></td><td>${new Date(loan.returnedAt).toLocaleString()}</td></tr>
</table>
<p>Thank you for returning the device. You can now borrow another device if needed.</p>
<p>Thank you for using the Campus Device Loan System.</p>
    `.trim()
  };
}

/**
 * Generate waitlist notification email
 */
function waitlistNotificationEmail(subscription, modelName) {
  return {
    subject: `Device Available: ${modelName}`,
    text: `
Good news! A device you were waiting for is now available!

Device: ${modelName}

You have been removed from the waitlist. Please log in to the Campus Device Loan System to reserve this device before someone else does.

Note: This notification does not guarantee availability. First come, first served.

Thank you for using the Campus Device Loan System.
    `.trim(),
    html: `
<h2>Good news! A device you were waiting for is now available!</h2>
<p><strong>Device:</strong> ${modelName}</p>
<p>You have been removed from the waitlist. Please log in to the Campus Device Loan System to reserve this device before someone else does.</p>
<p><em>Note: This notification does not guarantee availability. First come, first served.</em></p>
<p>Thank you for using the Campus Device Loan System.</p>
    `.trim()
  };
}

module.exports = {
  sendEmail,
  reservationConfirmationEmail,
  collectionConfirmationEmail,
  returnConfirmationEmail,
  waitlistNotificationEmail
};
