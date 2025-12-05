import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { Webhook, WebhookLog, WebhookEvent, WebhookLogStatus } from '../entities/webhook.entity';
import { EventEntity } from '../../events/entities/event.entity';
import axios from 'axios';
import { HttpError } from '../../../utils/http-error';

export class WebhookService {
  private webhookRepository: Repository<Webhook>;
  private webhookLogRepository: Repository<WebhookLog>;

  constructor() {
    this.webhookRepository = postgresDataSource.getRepository(Webhook);
    this.webhookLogRepository = postgresDataSource.getRepository(WebhookLog);
  }

  async createWebhook(eventId: number, webhookData: Partial<Webhook>): Promise<Webhook> {
    const webhook = this.webhookRepository.create({
      ...webhookData,
      event_id: eventId,
      is_active: webhookData.is_active ?? true,
      max_retry_attempts: webhookData.max_retry_attempts ?? 3,
      timeout_seconds: webhookData.timeout_seconds ?? 30
    });

    return await this.webhookRepository.save(webhook);
  }

  async getWebhooksByEvent(eventId: number): Promise<Webhook[]> {
    return await this.webhookRepository.find({
      where: { event_id: eventId },
      relations: ['logs'],
      order: { created_at: 'DESC' }
    });
  }

  async getWebhookById(id: number): Promise<Webhook | null> {
    return await this.webhookRepository.findOne({
      where: { id },
      relations: ['event', 'logs']
    });
  }

  async updateWebhook(id: number, updateData: Partial<Webhook>): Promise<Webhook | null> {
    const webhook = await this.getWebhookById(id);
    if (!webhook) return null;

    Object.assign(webhook, updateData);
    return await this.webhookRepository.save(webhook);
  }

  async deleteWebhook(id: number): Promise<boolean> {
    const result = await this.webhookRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async toggleWebhook(id: number): Promise<Webhook | null> {
    const webhook = await this.getWebhookById(id);
    if (!webhook) return null;

    webhook.is_active = !webhook.is_active;
    return await this.webhookRepository.save(webhook);
  }

  async triggerWebhook(webhookId: number, eventType: WebhookEvent, payload: any): Promise<WebhookLog> {
    const webhook = await this.getWebhookById(webhookId);
    if (!webhook) {
      throw new HttpError(404, 'Webhook not found');
    }

    if (!webhook.is_active) {
      throw new HttpError(400, 'Webhook is not active');
    }

    if (!webhook.events.includes(eventType)) {
      throw new HttpError(400, 'Webhook is not configured for this event type');
    }

    const log = await this.createWebhookLog(webhookId, eventType, payload);

    try {
      const response = await this.sendWebhookRequest(webhook, payload);
      await this.updateWebhookLog(log.id, {
        status: WebhookLogStatus.SUCCESS,
        response_status: response.status,
        response_body: JSON.stringify(response.data),
        completed_at: new Date()
      });
    } catch (error: any) {
      await this.updateWebhookLog(log.id, {
        status: WebhookLogStatus.FAILED,
        response_status: error.response?.status || 0,
        response_body: error.message,
        error_message: error.message,
        completed_at: new Date()
      });

      // Schedule retry if attempts remaining
      if (log.retry_count < webhook.max_retry_attempts) {
        setTimeout(() => this.retryWebhook(log.id), 5000 * (log.retry_count + 1));
      }
    }

    return log;
  }

  private async sendWebhookRequest(webhook: Webhook, payload: any): Promise<any> {
    return await axios.post(webhook.url, payload, {
      timeout: webhook.timeout_seconds * 1000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Events-Webhook/1.0',
        ...(webhook.headers ? (typeof webhook.headers === 'string' ? JSON.parse(webhook.headers) : webhook.headers) : {})
      }
    });
  }

  async retryWebhook(logId: number): Promise<void> {
    const log = await this.getWebhookLogById(logId);
    if (!log || !log.webhook) return;

    const webhook = log.webhook;
    if (log.retry_count >= webhook.max_retry_attempts) {
      await this.updateWebhookLog(logId, {
        status: WebhookLogStatus.MAX_RETRIES_EXCEEDED
      });
      return;
    }

    await this.updateWebhookLog(logId, {
      status: WebhookLogStatus.RETRYING,
      retry_count: log.retry_count + 1
    });

    try {
      const response = await this.sendWebhookRequest(webhook, JSON.parse(log.request_body || '{}'));
      await this.updateWebhookLog(logId, {
        status: WebhookLogStatus.SUCCESS,
        response_status: response.status,
        response_body: JSON.stringify(response.data),
        completed_at: new Date()
      });
    } catch (error: any) {
      await this.updateWebhookLog(logId, {
        status: WebhookLogStatus.FAILED,
        response_status: error.response?.status || 0,
        response_body: error.message,
        error_message: error.message,
        completed_at: new Date()
      });

      // Schedule another retry if attempts remaining
      if (log.retry_count + 1 < webhook.max_retry_attempts) {
        setTimeout(() => this.retryWebhook(logId), 10000 * (log.retry_count + 1));
      }
    }
  }

  private async createWebhookLog(webhookId: number, eventType: WebhookEvent, payload: any): Promise<WebhookLog> {
    const log = this.webhookLogRepository.create({
      webhook_id: webhookId,
      event_type: eventType,
      request_body: JSON.stringify(payload),
      status: WebhookLogStatus.PENDING,
      retry_count: 0
    });

    return await this.webhookLogRepository.save(log);
  }

  private async updateWebhookLog(id: number, updateData: Partial<WebhookLog>): Promise<void> {
    await this.webhookLogRepository.update(id, updateData);
  }

  private async getWebhookLogById(id: number): Promise<WebhookLog | null> {
    return await this.webhookLogRepository.findOne({
      where: { id },
      relations: ['webhook']
    });
  }

  async getWebhookLogs(webhookId: number, limit: number = 50): Promise<WebhookLog[]> {
    return await this.webhookLogRepository.find({
      where: { webhook_id: webhookId },
      order: { created_at: 'DESC' },
      take: limit
    });
  }

  async getWebhookStats(webhookId: number): Promise<any> {
    const logs = await this.webhookLogRepository
      .createQueryBuilder('log')
      .where('log.webhook_id = :webhookId', { webhookId })
      .getMany();

    const total = logs.length;
    const successful = logs.filter(log => log.status === WebhookLogStatus.SUCCESS).length;
    const failed = logs.filter(log => log.status === WebhookLogStatus.FAILED).length;
    const pending = logs.filter(log => log.status === WebhookLogStatus.PENDING).length;

    return {
      total_attempts: total,
      successful_deliveries: successful,
      failed_deliveries: failed,
      pending_deliveries: pending,
      success_rate: total > 0 ? (successful / total) * 100 : 0,
      average_response_time: this.calculateAverageResponseTime(logs)
    };
  }

  private calculateAverageResponseTime(logs: WebhookLog[]): number {
    const completedLogs = logs.filter(log => log.completed_at && log.created_at);
    if (completedLogs.length === 0) return 0;

    const totalTime = completedLogs.reduce((sum, log) => {
      const responseTime = log.completed_at!.getTime() - log.created_at!.getTime();
      return sum + responseTime;
    }, 0);

    return totalTime / completedLogs.length;
  }

  async testWebhook(webhookId: number): Promise<any> {
    const webhook = await this.getWebhookById(webhookId);
    if (!webhook) {
      throw new HttpError(404, 'Webhook not found');
    }

    const testPayload = {
      event: 'webhook.test',
      timestamp: new Date().toISOString(),
      data: {
        webhook_id: webhookId,
        message: 'This is a test webhook delivery from Events'
      }
    };

    try {
      const response = await this.sendWebhookRequest(webhook, testPayload);
      return {
        success: true,
        status: response.status,
        response: response.data,
        message: 'Webhook test successful'
      };
    } catch (error: any) {
      return {
        success: false,
        status: error.response?.status || 0,
        error: error.message,
        message: 'Webhook test failed'
      };
    }
  }
}