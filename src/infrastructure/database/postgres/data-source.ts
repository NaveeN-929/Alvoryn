import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { env } from '../../../config/env';
import { AccountEntity } from '../../../modules/accounts/entities/account.entity';
import { UserEntity } from '../../../modules/users/entities/user.entity';
import { OrganizerEntity } from '../../../modules/organizers/entities/organizer.entity';
import { EventEntity } from '../../../modules/events/entities/event.entity';
import { ProductCategoryEntity } from '../../../modules/product-categories/entities/product-category.entity';
import { ProductEntity } from '../../../modules/products/entities/product.entity';
import { OrderEntity } from '../../../modules/orders/entities/order.entity';
import { OrderItemEntity } from '../../../modules/orders/entities/order-item.entity';
import { AttendeeEntity } from '../../../modules/attendees/entities/attendee.entity';
import { Question } from '../../../modules/questions/entities/question.entity';
import { QuestionAnswer } from '../../../modules/questions/entities/question-answer.entity';
import { PromoCode } from '../../../modules/promo-codes/entities/promo-code.entity';
import { Message } from '../../../modules/messages/entities/message.entity';
import { Affiliate } from '../../../modules/affiliates/entities/affiliate.entity';
import { EventSettings } from '../../../modules/event-settings/entities/event-settings.entity';
import { Webhook, WebhookLog } from '../../../modules/webhooks/entities/webhook.entity';
import { Report } from '../../../modules/reports/entities/report.entity';
import { Image } from '../../../modules/images/entities/image.entity';
import { Tax, Fee } from '../../../modules/taxes-fees/entities/tax-fee.entity';
import { EmailTemplate, EmailLog } from '../../../modules/email-templates/entities/email-template.entity';
import { AdminLog, SystemSetting, AdminUserRole, UserPermission } from '../../../modules/admin/entities/admin.entity';
import { CheckInList } from '../../../modules/check-ins/entities/check-in-list.entity';
import { CheckIn } from '../../../modules/check-ins/entities/check-in.entity';
import { CapacityAssignment } from '../../../modules/capacity-assignments/entities/capacity-assignment.entity';

export const postgresDataSource = new DataSource({
  type: 'postgres',
  host: env.postgres.host,
  port: env.postgres.port,
  username: env.postgres.user,
  password: env.postgres.password,
  database: env.postgres.database,
  logging: env.postgres.logging,
  ssl: env.postgres.ssl ? { rejectUnauthorized: false } : false,
  synchronize: true, // Enable for development - creates tables automatically
  entities: [
    AccountEntity,
    UserEntity,
    OrganizerEntity,
    EventEntity,
    ProductCategoryEntity,
    ProductEntity,
    OrderEntity,
    OrderItemEntity,
    AttendeeEntity,

    // Feature entities
    Question,
    QuestionAnswer,
    PromoCode,
    Message,
    Affiliate,
    EventSettings,

    // Advanced entities
    Webhook,
    WebhookLog,
    Report,
    Image,

    // Financial entities
    Tax,
    Fee,

    // Email entities
    EmailTemplate,
    EmailLog,

    // Admin entities
    AdminLog,
    SystemSetting,
    AdminUserRole,
    UserPermission,

    // Check-in entities
    CheckInList,
    CheckIn,

    // Capacity entities
    CapacityAssignment
  ]
});

