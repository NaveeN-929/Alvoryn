import { Router } from 'express';
import { EmailTemplateService } from '../services/email-template.service';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { EmailTemplate, EmailLog } from '../entities/email-template.entity';

const router = Router();
const emailTemplateRepository = postgresDataSource.getRepository(EmailTemplate);
const emailLogRepository = postgresDataSource.getRepository(EmailLog);
const emailTemplateService = new EmailTemplateService(emailTemplateRepository, emailLogRepository);

// Template Management
router.post('/', async (req, res, next) => {
  try {
    const result = await emailTemplateService.createTemplate(req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const result = await emailTemplateService.updateTemplate(
      parseInt(req.params.id),
      req.body
    );
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await emailTemplateService.deleteTemplate(parseInt(req.params.id));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const result = await emailTemplateService.getTemplate(parseInt(req.params.id));
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/event/:eventId', async (req, res, next) => {
  try {
    const result = await emailTemplateService.getTemplatesByEvent(parseInt(req.params.eventId));
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/event/:eventId/default/:type', async (req, res, next) => {
  try {
    const result = await emailTemplateService.getDefaultTemplate(
      parseInt(req.params.eventId),
      req.params.type as any
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// Template Actions
router.post('/:id/preview', async (req, res, next) => {
  try {
    const result = await emailTemplateService.previewTemplate(
      parseInt(req.params.id),
      req.body.variables || {}
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/send', async (req, res, next) => {
  try {
    const result = await emailTemplateService.sendEmail(req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/bulk-send', async (req, res, next) => {
  try {
    const result = await emailTemplateService.bulkSendEmails(
      parseInt(req.params.id),
      req.body.recipients
    );
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/duplicate', async (req, res, next) => {
  try {
    const result = await emailTemplateService.duplicateTemplate(
      parseInt(req.params.id),
      req.body.newName
    );
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Email Logs & Stats
router.get('/logs/event/:eventId', async (req, res, next) => {
  try {
    const result = await emailTemplateService.getEmailLogs(
      parseInt(req.params.eventId),
      req.query.template_id ? parseInt(req.query.template_id as string) : undefined,
      req.query.status as string
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/logs/:logId/retry', async (req, res, next) => {
  try {
    const result = await emailTemplateService.retryFailedEmail(parseInt(req.params.logId));
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.get('/stats/event/:eventId', async (req, res, next) => {
  try {
    const result = await emailTemplateService.getEmailStats(parseInt(req.params.eventId));
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// Reference Data
router.get('/types/list', async (req, res, next) => {
  try {
    const result = ['welcome', 'confirmation', 'reminder', 'cancellation', 'refund']; // TODO: Implement getTemplateTypes method
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/statuses/list', async (req, res, next) => {
  try {
    const result = ['active', 'inactive', 'draft']; // TODO: Implement getTemplateStatuses method
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;