/**
 * Subscribe to Waitlist Azure Function
 * Allows students to join waitlist when devices are unavailable
 */
const { app } = require('@azure/functions');
const { getContainer } = require('../services/cosmosClient');
const { v4: uuidv4 } = require('uuid');
const { requireAuth } = require('../middleware/auth');
const { getCorrelationId, correlationHeaders, createCorrelatedLogger } = require('../middleware/correlation');
const { trackWaitlistSubscription, trackRequest, trackException } = require('../services/metricsService');

app.http('subscribe', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'subscribe',
  handler: async (request, context) => {
    const correlationId = getCorrelationId(request);
    const log = createCorrelatedLogger(context, correlationId);
    const startTime = Date.now();
    
    log('info', 'Subscribe to waitlist request received');

    // Authenticate and check role
    const auth = await requireAuth(['student'])(request);
    if (auth.error) {
      trackRequest('subscribe', 401, Date.now() - startTime, false, correlationId);
      return auth.error;
    }

    try {
      const body = await request.json();
      const { modelId } = body;

      if (!modelId) {
        trackRequest('subscribe', 400, Date.now() - startTime, false, correlationId);
        return {
          status: 400,
          headers: correlationHeaders(correlationId),
          jsonBody: {
            success: false,
            error: 'modelId is required',
            correlationId
          }
        };
      }

      // Get user info from token
      const userId = auth.user.sub;
      const userEmail = auth.user.email || 'unknown';

      // Check if model exists
      const modelsContainer = getContainer('DeviceModels');
      const { resources: models } = await modelsContainer.items
        .query({
          query: 'SELECT * FROM c WHERE c.modelId = @modelId',
          parameters: [{ name: '@modelId', value: modelId }]
        })
        .fetchAll();

      if (models.length === 0) {
        return {
          status: 404,
          jsonBody: {
            success: false,
            error: 'Device model not found'
          }
        };
      }

      const model = models[0];

      // Check if user already has an active subscription for this model
      const waitlistContainer = getContainer('Waitlist');
      const { resources: existing } = await waitlistContainer.items
        .query({
          query: 'SELECT * FROM c WHERE c.modelId = @modelId AND c.userId = @userId AND c.status = "waiting"',
          parameters: [
            { name: '@modelId', value: modelId },
            { name: '@userId', value: userId }
          ]
        })
        .fetchAll();

      if (existing.length > 0) {
        return {
          status: 409,
          jsonBody: {
            success: false,
            error: 'Already subscribed to waitlist for this device',
            subscriptionId: existing[0].id
          }
        };
      }

      // Check if user already has an active loan for this model
      const loansContainer = getContainer('Loans');
      const { resources: activeLoans } = await loansContainer.items
        .query({
          query: 'SELECT * FROM c WHERE c.userId = @userId AND c.modelId = @modelId AND c.status IN ("reserved", "collected")',
          parameters: [
            { name: '@userId', value: userId },
            { name: '@modelId', value: modelId }
          ]
        })
        .fetchAll();

      if (activeLoans.length > 0) {
        return {
          status: 409,
          jsonBody: {
            success: false,
            error: 'You already have an active loan for this device model'
          }
        };
      }

      // Create waitlist subscription
      const subscriptionId = uuidv4();
      const subscription = {
        id: subscriptionId,
        modelId: modelId,
        modelName: model.name,
        userId: userId,
        userEmail: userEmail,
        status: 'waiting',
        subscribedAt: new Date().toISOString(),
        notifiedAt: null,
        expiresAt: null
      };

      await waitlistContainer.items.create(subscription);

      // Track successful subscription
      trackWaitlistSubscription(modelId, subscriptionId, correlationId);
      trackRequest('subscribe', 201, Date.now() - startTime, true, correlationId);

      log('info', `User ${userId} subscribed to waitlist for ${modelId}`);

      return {
        status: 201,
        headers: correlationHeaders(correlationId),
        jsonBody: {
          success: true,
          subscriptionId: subscriptionId,
          message: `Added to waitlist for ${model.name}. You'll be notified when a device becomes available.`,
          correlationId
        }
      };

    } catch (error) {
      log('error', 'Subscribe error', { error: error.message });
      trackException(error, correlationId);
      trackRequest('subscribe', 500, Date.now() - startTime, false, correlationId);
      return {
        status: 500,
        headers: correlationHeaders(correlationId),
        jsonBody: {
          success: false,
          error: 'Internal server error',
          correlationId
        }
      };
    }
  }
});

// GET /api/subscriptions/my - Get user's waitlist subscriptions
app.http('getMySubscriptions', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'subscriptions/my',
  handler: async (request, context) => {
    context.log('Get my subscriptions request');

    // Authenticate
    const auth = await requireAuth()(request);
    if (auth.error) {
      return auth.error;
    }

    try {
      const userId = auth.user.sub;
      const waitlistContainer = getContainer('Waitlist');

      const { resources: subscriptions } = await waitlistContainer.items
        .query({
          query: 'SELECT * FROM c WHERE c.userId = @userId ORDER BY c.subscribedAt DESC',
          parameters: [{ name: '@userId', value: userId }]
        })
        .fetchAll();

      return {
        status: 200,
        jsonBody: {
          success: true,
          subscriptions: subscriptions
        }
      };

    } catch (error) {
      context.error('Get subscriptions error:', error);
      return {
        status: 500,
        jsonBody: {
          success: false,
          error: 'Internal server error'
        }
      };
    }
  }
});

// DELETE /api/subscriptions/{id} - Cancel a waitlist subscription
app.http('cancelSubscription', {
  methods: ['DELETE'],
  authLevel: 'anonymous',
  route: 'subscriptions/{id}',
  handler: async (request, context) => {
    context.log('Cancel subscription request');

    // Authenticate
    const auth = await requireAuth()(request);
    if (auth.error) {
      return auth.error;
    }

    try {
      const subscriptionId = request.params.id;
      const userId = auth.user.sub;
      const waitlistContainer = getContainer('Waitlist');

      // Find the subscription
      const { resources: subscriptions } = await waitlistContainer.items
        .query({
          query: 'SELECT * FROM c WHERE c.id = @id',
          parameters: [{ name: '@id', value: subscriptionId }]
        })
        .fetchAll();

      if (subscriptions.length === 0) {
        return {
          status: 404,
          jsonBody: {
            success: false,
            error: 'Subscription not found'
          }
        };
      }

      const subscription = subscriptions[0];

      // Check ownership
      if (subscription.userId !== userId) {
        return {
          status: 403,
          jsonBody: {
            success: false,
            error: 'You can only cancel your own subscriptions'
          }
        };
      }

      // Delete the subscription
      await waitlistContainer.item(subscriptionId, subscription.modelId).delete();

      return {
        status: 200,
        jsonBody: {
          success: true,
          message: 'Subscription cancelled'
        }
      };

    } catch (error) {
      context.error('Cancel subscription error:', error);
      return {
        status: 500,
        jsonBody: {
          success: false,
          error: 'Internal server error'
        }
      };
    }
  }
});
