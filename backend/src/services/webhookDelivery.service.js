// backend/src/services/webhookDelivery.service.js
const axios = require('axios');
const crypto = require('crypto');
const Webhook = require('../models/Webhook');

class WebhookDeliveryService {
  /**
   * Trigger webhooks for a specific form and event
   */
  async triggerWebhooks(formId, eventType, payload) {
    try {
      // Find all active webhooks for this form that listen to this event
      const webhooks = await Webhook.find({
        form: formId,
        active: true,
        events: eventType,
      });

      if (webhooks.length === 0) {
        return { triggered: 0, message: 'No active webhooks found' };
      }

      // Trigger all webhooks in parallel
      const results = await Promise.allSettled(
        webhooks.map((webhook) => this.deliverWebhook(webhook, eventType, payload))
      );

      const successful = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      return {
        triggered: webhooks.length,
        successful,
        failed,
        message: `Triggered ${webhooks.length} webhooks: ${successful} succeeded, ${failed} failed`,
      };
    } catch (error) {
      console.error('Error triggering webhooks:', error);
      throw error;
    }
  }

  /**
   * Deliver a single webhook with retry logic
   */
  async deliverWebhook(webhook, eventType, payload, attempt = 1) {
    const maxRetries = webhook.retryConfig?.maxRetries || 3;
    const retryDelay = webhook.retryConfig?.retryDelay || 1000;

    try {
      // Prepare webhook payload
      const webhookPayload = {
        event: eventType,
        timestamp: new Date().toISOString(),
        data: payload,
        form: webhook.form,
      };

      // Generate signature if secret is configured
      const headers = {
        'Content-Type': 'application/json',
        'User-Agent': 'FormCraft-Webhook/1.0',
      };

      if (webhook.secret) {
        const signature = this.generateSignature(webhookPayload, webhook.secret);
        headers['X-Webhook-Signature'] = signature;
      }

      // Send webhook
      const response = await axios.post(webhook.url, webhookPayload, {
        headers,
        timeout: 10000, // 10 seconds
      });

      // Update webhook stats on success
      await Webhook.findByIdAndUpdate(webhook._id, {
        lastTriggered: new Date(),
        lastStatus: 'success',
        $inc: { successCount: 1 },
      });

      return {
        success: true,
        status: response.status,
        webhookId: webhook._id,
      };
    } catch (error) {
      console.error(
        `Webhook delivery failed (attempt ${attempt}/${maxRetries}):`,
        error.message
      );

      // Retry logic
      if (attempt < maxRetries) {
        await this.sleep(retryDelay * attempt); // Exponential backoff
        return this.deliverWebhook(webhook, eventType, payload, attempt + 1);
      }

      // Max retries reached - update webhook stats
      await Webhook.findByIdAndUpdate(webhook._id, {
        lastTriggered: new Date(),
        lastStatus: 'failed',
        $inc: { failureCount: 1 },
      });

      throw new Error(`Webhook delivery failed after ${maxRetries} attempts`);
    }
  }

  /**
   * Generate HMAC signature for webhook verification
   */
  generateSignature(payload, secret) {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return `sha256=${hmac.digest('hex')}`;
  }

  /**
   * Sleep utility for retry delays
   */
  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Test a webhook by sending a ping event
   */
  async testWebhook(webhookId) {
    try {
      const webhook = await Webhook.findById(webhookId);
      if (!webhook) {
        throw new Error('Webhook not found');
      }

      const testPayload = {
        message: 'This is a test webhook delivery from FormCraft',
        timestamp: new Date().toISOString(),
      };

      const result = await this.deliverWebhook(webhook, 'webhook.test', testPayload);
      return { success: true, message: 'Test webhook delivered successfully', result };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

module.exports = new WebhookDeliveryService();
