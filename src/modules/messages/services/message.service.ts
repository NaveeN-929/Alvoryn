import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { Message, MessageStatus, RecipientType } from '../entities/message.entity';

export class MessageService {
  private messageRepository: Repository<Message>;

  constructor() {
    this.messageRepository = postgresDataSource.getRepository(Message);
  }

  async createMessage(eventId: number, createdBy: number, messageData: Partial<Message>): Promise<Message> {
    const message = this.messageRepository.create({
      ...messageData,
      event_id: eventId,
      created_by: createdBy
    });
    return await this.messageRepository.save(message);
  }

  async getMessages(eventId: number): Promise<Message[]> {
    return await this.messageRepository.find({
      where: { event_id: eventId },
      relations: ['creator'],
      order: { created_at: 'DESC' }
    });
  }

  async getMessage(messageId: number, eventId?: number): Promise<Message | null> {
    const queryBuilder = this.messageRepository.createQueryBuilder('message')
      .leftJoinAndSelect('message.creator', 'creator')
      .leftJoinAndSelect('message.event', 'event')
      .where('message.id = :messageId', { messageId });

    if (eventId) {
      queryBuilder.andWhere('message.event_id = :eventId', { eventId });
    }

    return await queryBuilder.getOne();
  }

  async updateMessage(messageId: number, eventId: number, messageData: Partial<Message>): Promise<Message | null> {
    await this.messageRepository.update(
      { id: messageId, event_id: eventId },
      messageData
    );
    return await this.getMessage(messageId, eventId);
  }

  async deleteMessage(messageId: number, eventId: number): Promise<boolean> {
    const result = await this.messageRepository.delete({
      id: messageId,
      event_id: eventId
    });
    return (result.affected ?? 0) > 0;
  }

  async sendMessage(messageId: number): Promise<Message | null> {
    const message = await this.getMessage(messageId);
    if (!message || !message.can_be_cancelled) {
      return null;
    }

    // Update status to sending
    await this.updateMessage(messageId, message.event_id, {
      status: MessageStatus.SENDING
    });

    try {
      // TODO: Implement actual email sending logic
      // For now, simulate sending
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Update status to sent
      return await this.updateMessage(messageId, message.event_id, {
        status: MessageStatus.SENT,
        sent_at: new Date(),
        sent_count: message.total_recipients
      });
    } catch (error) {
      // Update status to failed
      return await this.updateMessage(messageId, message.event_id, {
        status: MessageStatus.FAILED,
        failure_reason: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async scheduleMessage(messageId: number, scheduledAt: Date): Promise<Message | null> {
    return await this.updateMessage(messageId, 0, {
      status: MessageStatus.SCHEDULED,
      scheduled_at: scheduledAt
    });
  }

  async cancelMessage(messageId: number): Promise<Message | null> {
    const message = await this.getMessage(messageId);
    if (!message || !message.can_be_cancelled) {
      return null;
    }

    return await this.updateMessage(messageId, message.event_id, {
      status: MessageStatus.CANCELLED
    });
  }

  async getMessageStatistics(eventId: number): Promise<any> {
    const messages = await this.getMessages(eventId);

    const stats = {
      total_messages: messages.length,
      sent_messages: messages.filter(m => m.status === MessageStatus.SENT).length,
      failed_messages: messages.filter(m => m.status === MessageStatus.FAILED).length,
      draft_messages: messages.filter(m => m.status === MessageStatus.DRAFT).length,
      scheduled_messages: messages.filter(m => m.status === MessageStatus.SCHEDULED).length,
      total_recipients: messages.reduce((sum, m) => sum + m.total_recipients, 0),
      total_sent: messages.reduce((sum, m) => sum + m.sent_count, 0)
    };

    return stats;
  }
}

