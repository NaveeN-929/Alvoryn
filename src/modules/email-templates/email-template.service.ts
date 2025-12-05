
import { Repository } from 'typeorm';
import { EmailTemplate, EmailTemplateType, EmailTemplateStatus, EmailLog } from './entities/email-template.entity';
import * as nodemailer from 'nodemailer';

export interface CreateEmailTemplateDto {
  name: string;
  subject: string;
  type: EmailTemplateType;
  html_content: string;
  text_content?: string;
  status?: EmailTemplateStatus;
  variables?: Record<string, any>;
  sender_name?: string;
  sender_email?: string;
  reply_to?: string;
  is_default?: boolean;
  send_conditions?: any;
  delay_minutes?: number;
  attachments?: any[];
  event_id: number;
  created_by: number;
}

export interface UpdateEmailTemplateDto {
  name?: string;
  subject?: string;
  html_content?: string;
  text_content?: string;
  status?: EmailTemplateStatus;
  variables?: Record<string, any>;
  sender_name?: string;
  sender_email?: string;
  reply_to?: string;
  is_default?: boolean;
  send_conditions?: any;
  delay_minutes?: number;
  attachments?: any[];
}

export interface SendEmailDto {
  template_id: number;
  recipient_email: string;
  recipient_name?: string;
  variables?: Record<string, any>;
  order_id?: number;
  attendee_id?: number;
  schedule_at?: Date;
}

class NotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundException';
  }
}

class BadRequestException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BadRequestException';
  }
}

export class EmailTemplateService {
  private transporter: nodemailer.Transporter;

  constructor(
    private readonly emailTemplateRepository: Repository<EmailTemplate>,
    private readonly emailLogRepository: Repository<EmailLog>,
  ) {
    // Configure email transporter (use environment variables)
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.MAIL_PORT || '587'),
      secure: process.env.MAIL_ENCRYPTION === 'ssl',
      auth: {
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
      },
    });
  }

  async createTemplate(data: CreateEmailTemplateDto): Promise<EmailTemplate> {
    // If setting as default, unset other defaults for this type and event
    if (data.is_default) {
      await this.emailTemplateRepository.update(
        { event_id: data.event_id, type: data.type, is_default: true },
        { is_default: false }
      );
    }

    const template = this.emailTemplateRepository.create(data);
    return await this.emailTemplateRepository.save(template);
  }

  async updateTemplate(id: number, data: UpdateEmailTemplateDto): Promise<EmailTemplate> {
    const template = await this.emailTemplateRepository.findOne({ 
      where: { id },
      relations: ['event', 'creator']
    });
    
    if (!template) {
      throw new NotFoundException('Email template not found');
    }

    // If setting as default, unset other defaults for this type and event
    if (data.is_default) {
      await this.emailTemplateRepository.update(
        { event_id: template.event_id, type: template.type, is_default: true },
        { is_default: false }
      );
    }

    Object.assign(template, data);
    return await this.emailTemplateRepository.save(template);
  }

  async deleteTemplate(id: number): Promise<void> {
    const result = await this.emailTemplateRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Email template not found');
    }
  }

  async getTemplate(id: number): Promise<EmailTemplate> {
    const template = await this.emailTemplateRepository.findOne({ 
      where: { id },
      relations: ['event', 'creator']
    });
    
    if (!template) {
      throw new NotFoundException('Email template not found');
    }
    
    return template;
  }

  async getTemplatesByEvent(eventId: number): Promise<EmailTemplate[]> {
    return await this.emailTemplateRepository.find({
      where: { event_id: eventId },
      relations: ['creator'],
      order: { type: 'ASC', created_at: 'DESC' }
    });
  }

  async getDefaultTemplate(eventId: number, type: EmailTemplateType): Promise<EmailTemplate | null> {
    return await this.emailTemplateRepository.findOne({
      where: { 
        event_id: eventId, 
        type: type, 
        is_default: true, 
        status: EmailTemplateStatus.ACTIVE 
      }
    });
  }

  async previewTemplate(id: number, variables: Record<string, any> = {}): Promise<{ subject: string; html_content: string; text_content?: string }> {
    const template = await this.getTemplate(id);
    
    const subject = this.replaceVariables(template.subject, variables);
    const html_content = this.replaceVariables(template.html_content, variables);
    const text_content = template.text_content ? this.replaceVariables(template.text_content, variables) : undefined;

    return { subject, html_content, text_content };
  }

  async sendEmail(data: SendEmailDto): Promise<EmailLog> {
    const template = await this.getTemplate(data.template_id);
    
    if (template.status !== EmailTemplateStatus.ACTIVE) {
      throw new BadRequestException('Template is not active');
    }

    // Merge template variables with provided variables
    const variables = { ...template.variables, ...data.variables };

    // Create email log entry
    const emailLog = this.emailLogRepository.create({
      recipient_email: data.recipient_email,
      recipient_name: data.recipient_name,
      subject: this.replaceVariables(template.subject, variables),
      template_type: template.type,
      status: 'pending',
      template_id: template.id,
      event_id: template.event_id,
      order_id: data.order_id,
      attendee_id: data.attendee_id,
      variables_used: variables
    });

    const savedLog = await this.emailLogRepository.save(emailLog);

    try {
      // Prepare email content
      const subject = this.replaceVariables(template.subject, variables);
      const html = this.replaceVariables(template.html_content, variables);
      const text = template.text_content ? this.replaceVariables(template.text_content, variables) : undefined;

      // Send email
      const info = await this.transporter.sendMail({
        from: template.sender_email ? `"${template.sender_name || 'Event System'}" <${template.sender_email}>` : undefined,
        to: data.recipient_name ? `"${data.recipient_name}" <${data.recipient_email}>` : data.recipient_email,
        replyTo: template.reply_to,
        subject: subject,
        html: html,
        text: text,
        attachments: template.attachments
      });

      // Update log with success
      savedLog.status = 'sent';
      savedLog.message_id = info.messageId;
      savedLog.sent_at = new Date();
      
      return await this.emailLogRepository.save(savedLog);

    } catch (error) {
      // Update log with error
      savedLog.status = 'failed';
      savedLog.error_message = error instanceof Error ? error.message : 'Unknown error';
      
      return await this.emailLogRepository.save(savedLog);
    }
  }

  async retryFailedEmail(logId: number): Promise<EmailLog> {
    const log = await this.emailLogRepository.findOne({ 
      where: { id: logId },
      relations: ['template']
    });

    if (!log || log.status !== 'failed') {
      throw new BadRequestException('Email log not found or not in failed status');
    }

    if (log.retry_count >= 3) {
      throw new BadRequestException('Maximum retry attempts reached');
    }

    try {
      const template = log.template;
      const variables = log.variables_used || {};

      const subject = this.replaceVariables(template.subject, variables);
      const html = this.replaceVariables(template.html_content, variables);
      const text = template.text_content ? this.replaceVariables(template.text_content, variables) : undefined;

      const info = await this.transporter.sendMail({
        from: template.sender_email ? `"${template.sender_name || 'Event System'}" <${template.sender_email}>` : undefined,
        to: log.recipient_name ? `"${log.recipient_name}" <${log.recipient_email}>` : log.recipient_email,
        replyTo: template.reply_to,
        subject: subject,
        html: html,
        text: text,
        attachments: template.attachments
      });

      log.status = 'sent';
      log.message_id = info.messageId;
      log.sent_at = new Date();
      log.retry_count += 1;
      log.error_message = undefined;

    } catch (error) {
      log.retry_count += 1;
      log.error_message = error instanceof Error ? error.message : 'Unknown error';
    }

    return await this.emailLogRepository.save(log);
  }

  async getEmailLogs(eventId?: number, templateId?: number, status?: string): Promise<EmailLog[]> {
    const where: any = {};
    
    if (eventId) where.event_id = eventId;
    if (templateId) where.template_id = templateId;
    if (status) where.status = status;

    return await this.emailLogRepository.find({
      where,
      relations: ['template', 'event'],
      order: { created_at: 'DESC' }
    });
  }

  async getEmailStats(eventId: number): Promise<any> {
    const logs = await this.emailLogRepository.find({ where: { event_id: eventId } });

    const stats = {
      total_sent: logs.filter(log => log.status === 'sent').length,
      total_failed: logs.filter(log => log.status === 'failed').length,
      total_pending: logs.filter(log => log.status === 'pending').length,
      total_opened: logs.filter(log => log.opened_at).length,
      total_clicked: logs.filter(log => log.clicked_at).length,
      by_template: {} as Record<string, any>
    };

    // Group by template type
    logs.forEach(log => {
      if (!stats.by_template[log.template_type]) {
        stats.by_template[log.template_type] = {
          sent: 0,
          failed: 0,
          pending: 0,
          opened: 0,
          clicked: 0
        };
      }

      if (log.status === 'sent') stats.by_template[log.template_type].sent++;
      if (log.status === 'failed') stats.by_template[log.template_type].failed++;
      if (log.status === 'pending') stats.by_template[log.template_type].pending++;
      if (log.opened_at) stats.by_template[log.template_type].opened++;
      if (log.clicked_at) stats.by_template[log.template_type].clicked++;
    });

    return stats;
  }

  private replaceVariables(content: string, variables: Record<string, any>): string {
    let result = content;
    
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      result = result.replace(regex, String(value || ''));
    }
    
    return result;
  }

  async duplicateTemplate(id: number, newName: string): Promise<EmailTemplate> {
    const original = await this.getTemplate(id);
    
    const duplicated = this.emailTemplateRepository.create({
      ...original,
      id: undefined,
      name: newName,
      is_default: false,
      status: EmailTemplateStatus.DRAFT
    });

    return await this.emailTemplateRepository.save(duplicated);
  }

  async bulkSendEmails(templateId: number, recipients: Array<{ email: string; name?: string; variables?: Record<string, any> }>): Promise<EmailLog[]> {
    const results: EmailLog[] = [];

    for (const recipient of recipients) {
      try {
        const log = await this.sendEmail({
          template_id: templateId,
          recipient_email: recipient.email,
          recipient_name: recipient.name,
          variables: recipient.variables
        });
        results.push(log);
      } catch (error) {
        // Create failed log entry
        const template = await this.getTemplate(templateId);
        const failedLog = this.emailLogRepository.create({
          recipient_email: recipient.email,
          recipient_name: recipient.name,
          subject: template.subject,
          template_type: template.type,
          status: 'failed',
          template_id: template.id,
          event_id: template.event_id,
          error_message: error instanceof Error ? error.message : 'Unknown error'
        });
        const savedFailedLog = await this.emailLogRepository.save(failedLog);
        results.push(savedFailedLog);
      }
    }

    return results;
  }
}