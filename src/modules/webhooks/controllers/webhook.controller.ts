import { Router } from 'express';
// import { authMiddleware } from '../../../middleware/auth.middleware'; // TODO: Implement auth middleware
import { HttpError } from '../../../utils/http-error';
import { WebhookService } from '../services/webhook.service';
import { WebhookEvent } from '../entities/webhook.entity';

const router = Router();
const webhookService = new WebhookService();

// Create webhook
router.post('/events/:eventId/webhooks', async (req, res) => {
  const eventId = parseInt(req.params.eventId);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const webhook = await webhookService.createWebhook(eventId, req.body);
  res.status(201).json({
    success: true,
    data: webhook
  });
});

// Get webhooks for event
router.get('/events/:eventId/webhooks', async (req, res) => {
  const eventId = parseInt(req.params.eventId);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const webhooks = await webhookService.getWebhooksByEvent(eventId);
  res.json({
    success: true,
    data: webhooks
  });
});

// Get single webhook
router.get('/events/:eventId/webhooks/:id', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const webhookId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !webhookId || isNaN(webhookId)) {
    throw new HttpError(400, 'Invalid event ID or webhook ID');
  }

  const webhook = await webhookService.getWebhookById(webhookId);
  if (!webhook) {
    throw new HttpError(404, 'Webhook not found');
  }

  res.json({
    success: true,
    data: webhook
  });
});

// Update webhook
router.put('/events/:eventId/webhooks/:id', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const webhookId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !webhookId || isNaN(webhookId)) {
    throw new HttpError(400, 'Invalid event ID or webhook ID');
  }

  const webhook = await webhookService.updateWebhook(webhookId, req.body);
  if (!webhook) {
    throw new HttpError(404, 'Webhook not found');
  }

  res.json({
    success: true,
    data: webhook
  });
});

// Delete webhook
router.delete('/events/:eventId/webhooks/:id', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const webhookId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !webhookId || isNaN(webhookId)) {
    throw new HttpError(400, 'Invalid event ID or webhook ID');
  }

  const success = await webhookService.deleteWebhook(webhookId);
  if (!success) {
    throw new HttpError(404, 'Webhook not found');
  }

  res.json({
    success: true,
    message: 'Webhook deleted successfully'
  });
});

// Toggle webhook active status
router.patch('/events/:eventId/webhooks/:id/toggle', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const webhookId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !webhookId || isNaN(webhookId)) {
    throw new HttpError(400, 'Invalid event ID or webhook ID');
  }

  const webhook = await webhookService.toggleWebhook(webhookId);
  if (!webhook) {
    throw new HttpError(404, 'Webhook not found');
  }

  res.json({
    success: true,
    data: webhook,
    message: `Webhook ${webhook.is_active ? 'activated' : 'deactivated'} successfully`
  });
});

// Test webhook
router.post('/events/:eventId/webhooks/:id/test', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const webhookId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !webhookId || isNaN(webhookId)) {
    throw new HttpError(400, 'Invalid event ID or webhook ID');
  }

  const result = await webhookService.testWebhook(webhookId);
  res.json({
    success: true,
    data: result
  });
});

// Get webhook logs
router.get('/events/:eventId/webhooks/:id/logs', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const webhookId = parseInt(req.params.id);
  const limit = parseInt(req.query.limit as string) || 50;

  if (!eventId || isNaN(eventId) || !webhookId || isNaN(webhookId)) {
    throw new HttpError(400, 'Invalid event ID or webhook ID');
  }

  const logs = await webhookService.getWebhookLogs(webhookId, limit);
  res.json({
    success: true,
    data: logs
  });
});

// Get webhook statistics
router.get('/events/:eventId/webhooks/:id/stats', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const webhookId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !webhookId || isNaN(webhookId)) {
    throw new HttpError(400, 'Invalid event ID or webhook ID');
  }

  const stats = await webhookService.getWebhookStats(webhookId);
  res.json({
    success: true,
    data: stats
  });
});

// Trigger webhook manually
router.post('/events/:eventId/webhooks/:id/trigger', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const webhookId = parseInt(req.params.id);
  const { event_type, payload } = req.body;

  if (!eventId || isNaN(eventId) || !webhookId || isNaN(webhookId)) {
    throw new HttpError(400, 'Invalid event ID or webhook ID');
  }

  if (!event_type || !Object.values(WebhookEvent).includes(event_type)) {
    throw new HttpError(400, 'Valid event_type is required');
  }

  const log = await webhookService.triggerWebhook(webhookId, event_type, payload || {});
  res.json({
    success: true,
    data: log,
    message: 'Webhook triggered successfully'
  });
});

export default router;