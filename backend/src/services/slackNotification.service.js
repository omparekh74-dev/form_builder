// backend/src/services/slackNotification.service.js
const { WebClient } = require('@slack/web-api');
const axios = require('axios');
const SlackIntegration = require('../models/SlackIntegration');
const Form = require('../models/Form');
const Response = require('../models/Response');

class SlackNotificationService {
  /**
   * Send notification to Slack webhook
   */
  async sendWebhookNotification(webhookUrl, message, form) {
    try {
      const payload = {
        text: `📋 ${message}`,
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '📋 New Form Response',
              emoji: true,
            },
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*Form:*\n${form.title}`,
              },
              {
                type: 'mrkdwn',
                text: `*Time:*\n${new Date().toLocaleString()}`,
              },
            ],
          },
          {
            type: 'divider',
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: message,
            },
          },
        ],
      };

      const response = await axios.post(webhookUrl, payload);
      return { success: true, statusCode: response.status };
    } catch (error) {
      throw new Error(`Webhook notification failed: ${error.message}`);
    }
  }

  /**
   * Send notification via Slack bot
   */
  async sendBotNotification(botToken, channel, message, form, mentions = []) {
    try {
      const slack = new WebClient(botToken);

      // Format mentions
      const mentionText = mentions.length > 0 ? mentions.map((m) => `<@${m}>`).join(' ') : '';

      const text = `${mentionText ? mentionText + ' ' : ''}New response: ${form.title}`;

      const result = await slack.chat.postMessage({
        channel,
        text,
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `${mentionText ? mentionText + '\n' : ''}📋 *New Response: ${form.title}*\n${message}`,
            },
          },
        ],
      });

      return { success: true, ts: result.ts };
    } catch (error) {
      throw new Error(`Bot notification failed: ${error.message}`);
    }
  }

  /**
   * Trigger Slack notification when response is submitted
   */
  async notifyFormResponse(formId, responseId) {
    try {
      const integration = await SlackIntegration.findOne({
        form: formId,
        active: true,
        notifyOn: 'response.created',
      });

      if (!integration) {
        return { success: false, message: 'No active Slack integration' };
      }

      const form = await Form.findById(formId);
      const response = await Response.findById(responseId);

      if (!form || !response) {
        throw new Error('Form or response not found');
      }

      // Build message
      let message = integration.messageTemplate.replace('{{formTitle}}', form.title);

      if (integration.includeAnswers && response.answers && response.answers.length > 0) {
        const answers = response.answers
          .map((a) => {
            const field = form.fields.find((f) => f._id.toString() === a.fieldId.toString());
            return `• ${field?.label}: ${a.value}`;
          })
          .join('\n');
        message += `\n\n*Answers:*\n${answers}`;
      }

      // Send notification
      if (integration.botToken && integration.channel) {
        await this.sendBotNotification(
          integration.botToken,
          integration.channel,
          message,
          form,
          integration.mentionUsers
        );
      } else if (integration.webhookUrl) {
        await this.sendWebhookNotification(integration.webhookUrl, message, form);
      }

      // Update stats
      await SlackIntegration.findByIdAndUpdate(integration._id, {
        lastNotifiedAt: new Date(),
        $inc: { notificationCount: 1 },
      });

      return { success: true, message: 'Slack notification sent' };
    } catch (error) {
      console.error('Slack notification error:', error);

      // Log error
      if (integration) {
        await SlackIntegration.findByIdAndUpdate(integration._id, {
          $push: {
            errors: {
              timestamp: new Date(),
              message: error.message,
            },
          },
          $slice: { errors: -10 },
          $inc: { errorCount: 1 },
        });
      }

      return { success: false, message: error.message };
    }
  }

  /**
   * Test Slack integration
   */
  async testIntegration(integrationId) {
    try {
      const integration = await SlackIntegration.findById(integrationId);
      if (!integration) {
        throw new Error('Integration not found');
      }

      const form = await Form.findById(integration.form);
      const testMessage = `🧪 Test notification from FormCraft\nForm: ${form.title}`;

      if (integration.botToken && integration.channel) {
        await this.sendBotNotification(
          integration.botToken,
          integration.channel,
          testMessage,
          form
        );
      } else if (integration.webhookUrl) {
        await this.sendWebhookNotification(integration.webhookUrl, testMessage, form);
      }

      return { success: true, message: 'Test notification sent' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

module.exports = new SlackNotificationService();
