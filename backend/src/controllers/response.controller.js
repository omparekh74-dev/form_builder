// server/src/controllers/response.controller.js
const Response = require('../models/Response');
const Form = require('../models/Form');
const { Parser } = require('json2csv');
const { sendResponseNotification } = require('../services/emailService');
const webhookDeliveryService = require('../services/webhookDelivery.service');
const googleSheetsSyncService = require('../services/googleSheetsSync.service');
const slackNotificationService = require('../services/slackNotification.service');

// Public: submit a response
exports.submitResponse = async (req, res, next) => {
  try {
    const { formId } = req.params;
    const { answers } = req.body;

    const form = await Form.findById(formId).lean();
    if (!form || !form.settings?.isPublic) {
      return res.status(404).json({ message: 'Form not available' });
    }

    // Basic validation: ensure fieldIds exist in form
    const formFieldIds = new Set(form.fields.map((f) => f._id));
    const sanitizedAnswers =
      answers?.filter((a) => formFieldIds.has(a.fieldId)) || [];

    const response = await Response.create({
      form: form._id,
      answers: sanitizedAnswers,
      meta: {
        userAgent: req.headers['user-agent'],
        ip:
          req.headers['x-forwarded-for'] ||
          req.connection.remoteAddress ||
          '',
      },
    });

    // Send email notification if enabled
    console.log('=== FORM SUBMISSION EMAIL CHECK ===');
    console.log('notifyOnSubmission:', form.settings?.notifyOnSubmission);
    console.log('notificationEmail:', form.settings?.notificationEmail);
    console.log('EMAIL_USER env:', process.env.EMAIL_USER);
    
    if (form.settings?.notifyOnSubmission && form.settings?.notificationEmail) {
      console.log('✅ Triggering email notification to:', form.settings.notificationEmail);
      sendResponseNotification(form.settings.notificationEmail, form, sanitizedAnswers).catch((err) => {
        console.error('❌ Failed to send notification email:', err.message);
      });
    } else {
      console.log('❌ Email notification skipped - notifyOnSubmission or notificationEmail missing');
    }

    // Trigger webhooks for response.created event
    webhookDeliveryService
      .triggerWebhooks(form._id, 'response.created', {
        responseId: response._id,
        formId: form._id,
        answers: sanitizedAnswers,
        submittedAt: response.createdAt,
      })
      .catch((err) => {
        console.error('Failed to trigger webhooks:', err.message);
      });

    // Trigger Google Sheets sync if enabled
    googleSheetsSyncService
      .syncFormResponse(form._id, response._id)
      .catch((err) => {
        console.error('Failed to sync to Google Sheets:', err.message);
      });

    // Trigger Slack notification if enabled
    slackNotificationService
      .notifyFormResponse(form._id, response._id)
      .catch((err) => {
        console.error('Failed to send Slack notification:', err.message);
      });

    res.status(201).json({ message: 'Response submitted', responseId: response._id });
  } catch (err) {
    next(err);
  }
};

// Protected: list responses for a form (owner only)
exports.getResponsesForForm = async (req, res, next) => {
  try {
    const { formId } = req.params;

    const form = await Form.findOne({
      _id: formId,
      user: req.user._id,
    }).lean();

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    const responses = await Response.find({ form: formId })
      .sort('-createdAt')
      .lean();

    res.json({ form, responses });
  } catch (err) {
    next(err);
  }
};

// Protected: export CSV with human-readable values for special fields
exports.exportResponsesCsv = async (req, res, next) => {
  try {
    const { formId } = req.params;

    const form = await Form.findOne({
      _id: formId,
      user: req.user._id,
    }).lean();

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    const responses = await Response.find({ form: formId }).lean();

    // Build quick lookups of field metadata
    const fieldById = new Map();
    form.fields.forEach((f) => fieldById.set(String(f._id), f));

    // Helper: normalize file URLs
    const toAbsoluteFileUrl = (val) => {
      if (!val) return '';
      if (typeof val !== 'string') return String(val);
      if (/^https?:\/\//i.test(val)) return val; // already absolute
      if (val.startsWith('data:')) return '[inline file]';
      const base = `${req.protocol}://${req.get('host')}`;
      const path = val.startsWith('/') ? val : `/uploads/${val}`;
      return `${base}${path}`;
    };

    // Helper: format values based on field type for readability
    const formatAnswer = (field, value) => {
      if (!field) return value ?? '';
      const type = field.type;
      try {
        switch (type) {
          case 'checkbox':
            return Array.isArray(value) ? value.join(', ') : String(value ?? '');
          case 'file':
            return toAbsoluteFileUrl(value);
          case 'matrix': {
            if (!value || typeof value !== 'object') return '';
            const rows = field.matrixRows || [];
            const cols = field.matrixColumns || [];
            const pairs = Object.entries(value)
              .filter(([, checked]) => !!checked)
              .map(([key]) => {
                const [ri, ci] = key.split('-').map((n) => parseInt(n, 10));
                const rLabel = rows[ri] ?? `Row ${ri + 1}`;
                const cLabel = cols[ci] ?? `Column ${ci + 1}`;
                return `${rLabel} → ${cLabel}`;
              });
            return pairs.join('; ');
          }
          case 'signature':
            return value && typeof value === 'string' && value.startsWith('data:')
              ? 'Signature captured'
              : String(value ?? '');
          case 'image_choice': {
            const opts = Array.isArray(field.options) ? field.options : [];
            const selected = opts.find((o) => String(o.id) === String(value));
            return selected ? (selected.label || String(selected.id)) : String(value ?? '');
          }
          default:
            if (value && typeof value === 'object') return JSON.stringify(value);
            return String(value ?? '');
        }
      } catch (e) {
        return String(value ?? '');
      }
    };

    // Build rows: one row per response, uniform columns per form fields
    const rows = responses.map((r) => {
      const row = { submittedAt: r.createdAt };
      for (const f of form.fields) {
        const ans = (r.answers || []).find((a) => String(a.fieldId) === String(f._id));
        const col = f.label || String(f._id);
        row[col] = formatAnswer(f, ans ? ans.value : '');
      }
      return row;
    });

    const json2csv = new Parser();
    const csv = json2csv.parse(rows);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="responses-${formId}.csv"`
    );
    res.send(csv);
  } catch (err) {
    next(err);
  }
};
