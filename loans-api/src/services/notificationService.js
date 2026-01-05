/**
 * Notification Service
 * Handles sending notifications for loan events
 */
const { getContainer } = require('./cosmosClient');
const { 
  sendEmail,
  reservationConfirmationEmail,
  collectionConfirmationEmail,
  returnConfirmationEmail,
  waitlistNotificationEmail
} = require('./emailService');

/**
 * Send reservation confirmation to user
 * @param {Object} loan - The loan record
 * @param {Object} context - Azure Functions context
 */
async function notifyReservationConfirmed(loan, context) {
  if (!loan.userEmail) {
    context.log('No email address for user, skipping notification');
    return;
  }

  try {
    const emailContent = reservationConfirmationEmail(loan);
    await sendEmail({
      to: loan.userEmail,
      ...emailContent
    }, context);
  } catch (error) {
    // Don't fail the transaction if email fails
    context.error('Failed to send reservation confirmation:', error.message);
  }
}

/**
 * Send collection confirmation to user
 * @param {Object} loan - The loan record
 * @param {Object} context - Azure Functions context
 */
async function notifyDeviceCollected(loan, context) {
  if (!loan.userEmail) {
    context.log('No email address for user, skipping notification');
    return;
  }

  try {
    const emailContent = collectionConfirmationEmail(loan);
    await sendEmail({
      to: loan.userEmail,
      ...emailContent
    }, context);
  } catch (error) {
    // Don't fail the transaction if email fails
    context.error('Failed to send collection confirmation:', error.message);
  }
}

/**
 * Send return confirmation to user and notify waitlist
 * @param {Object} loan - The loan record
 * @param {Object} context - Azure Functions context
 */
async function notifyDeviceReturned(loan, context) {
  // Send confirmation to the returning user
  if (loan.userEmail) {
    try {
      const emailContent = returnConfirmationEmail(loan);
      await sendEmail({
        to: loan.userEmail,
        ...emailContent
      }, context);
    } catch (error) {
      context.error('Failed to send return confirmation:', error.message);
    }
  }

  // Notify the first person on the waitlist for this model
  await notifyWaitlistForModel(loan.modelId, loan.modelName, context);
}

/**
 * Notify the first person on the waitlist for a model
 * @param {string} modelId - The model ID
 * @param {string} modelName - The model name (for the email)
 * @param {Object} context - Azure Functions context
 */
async function notifyWaitlistForModel(modelId, modelName, context) {
  try {
    const waitlistContainer = getContainer('Waitlist');
    
    // Find the first person waiting for this model (ordered by subscribedAt)
    const { resources: waitingUsers } = await waitlistContainer.items
      .query({
        query: 'SELECT * FROM c WHERE c.modelId = @modelId AND c.status = "waiting"',
        parameters: [{ name: '@modelId', value: modelId }]
      })
      .fetchAll();

    if (waitingUsers.length === 0) {
      context.log(`No users waiting for model ${modelId}`);
      return;
    }

    // Sort by subscribedAt to get the first subscriber
    waitingUsers.sort((a, b) => new Date(a.subscribedAt) - new Date(b.subscribedAt));
    const firstInLine = waitingUsers[0];

    context.log(`Notifying ${firstInLine.userEmail} about available device ${modelId}`);

    // Send notification email
    if (firstInLine.userEmail) {
      const emailContent = waitlistNotificationEmail(firstInLine, modelName || modelId);
      const result = await sendEmail({
        to: firstInLine.userEmail,
        ...emailContent
      }, context);

      if (result.success) {
        // Update the waitlist entry to mark as notified
        firstInLine.status = 'notified';
        firstInLine.notifiedAt = new Date().toISOString();
        // Set expiration - they have 2 hours to reserve
        firstInLine.expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
        
        await waitlistContainer
          .item(firstInLine.id, firstInLine.modelId)
          .replace(firstInLine);
        
        context.log(`Waitlist entry ${firstInLine.id} marked as notified`);
      }
    }
  } catch (error) {
    // Don't fail the transaction if waitlist notification fails
    context.error('Failed to notify waitlist:', error.message);
  }
}

/**
 * Clean up expired waitlist notifications
 * Users who were notified but didn't reserve within the time window
 * @param {Object} context - Azure Functions context
 */
async function cleanupExpiredWaitlistNotifications(context) {
  try {
    const waitlistContainer = getContainer('Waitlist');
    const now = new Date().toISOString();

    const { resources: expired } = await waitlistContainer.items
      .query({
        query: 'SELECT * FROM c WHERE c.status = "notified" AND c.expiresAt < @now',
        parameters: [{ name: '@now', value: now }]
      })
      .fetchAll();

    context.log(`Found ${expired.length} expired waitlist notifications`);

    for (const entry of expired) {
      // Delete the expired entry
      await waitlistContainer.item(entry.id, entry.modelId).delete();
      context.log(`Deleted expired waitlist entry ${entry.id}`);
    }

    return expired.length;
  } catch (error) {
    context.error('Failed to cleanup expired notifications:', error.message);
    return 0;
  }
}

module.exports = {
  notifyReservationConfirmed,
  notifyDeviceCollected,
  notifyDeviceReturned,
  notifyWaitlistForModel,
  cleanupExpiredWaitlistNotifications
};
