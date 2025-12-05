import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { EventSettings } from '../entities/event-settings.entity';

export class EventSettingsService {
  private eventSettingsRepository: Repository<EventSettings>;

  constructor() {
    this.eventSettingsRepository = postgresDataSource.getRepository(EventSettings);
  }

  async getEventSettings(eventId: number): Promise<EventSettings | null> {
    return await this.eventSettingsRepository.findOne({
      where: { event_id: eventId },
      relations: ['event']
    });
  }

  async createEventSettings(eventId: number, settingsData: Partial<EventSettings>): Promise<EventSettings> {
    const settings = this.eventSettingsRepository.create({
      ...settingsData,
      event_id: eventId
    });
    return await this.eventSettingsRepository.save(settings);
  }

  async updateEventSettings(eventId: number, settingsData: Partial<EventSettings>): Promise<EventSettings> {
    let settings = await this.getEventSettings(eventId);

    if (!settings) {
      // Create default settings if they don't exist
      settings = await this.createEventSettings(eventId, settingsData);
    } else {
      // Update existing settings
      await this.eventSettingsRepository.update(
        { event_id: eventId },
        settingsData
      );
      settings = await this.getEventSettings(eventId);
    }

    return settings!;
  }

  async partialUpdateEventSettings(eventId: number, settingsData: Partial<EventSettings>): Promise<EventSettings> {
    let settings = await this.getEventSettings(eventId);

    if (!settings) {
      // Create with defaults if settings don't exist
      settings = await this.createEventSettings(eventId, settingsData);
    } else {
      // Merge with existing settings
      Object.keys(settingsData).forEach(key => {
        if ((settingsData as any)[key] !== undefined) {
          (settings as any)[key] = (settingsData as any)[key];
        }
      });

      await this.eventSettingsRepository.save(settings);
    }

    return settings!;
  }

  async deleteEventSettings(eventId: number): Promise<boolean> {
    const result = await this.eventSettingsRepository.delete({ event_id: eventId });
    return (result.affected ?? 0) > 0;
  }

  async getDefaultSettings(): Promise<Partial<EventSettings>> {
    return {
      allow_search_engine_indexing: true,
      require_attendee_approval: false,
      hide_getting_started_page: false,
      show_attendee_count: true,
      show_remaining_tickets: false,
      require_terms_acceptance: false,
      collect_user_data: false,
      send_order_confirmation_email: true,
      send_order_refund_email: true,
      send_order_update_email: false,
      send_ticket_email: true,
      enable_offline_checkin: false,
      enable_duplicate_checkin: false,
      enable_checkin_notifications: true,
      currency: 'USD',
      enable_privacy_policy: false,
      allow_cookies: true,
      notify_on_new_order: true,
      notify_on_order_update: false,
      notify_on_attendee_checkin: false,
      primary_color: '#007bff',
      secondary_color: '#6c757d',
      background_color: '#ffffff',
      text_color: '#333333'
    };
  }

  async resetToDefaults(eventId: number): Promise<EventSettings> {
    const defaultSettings = await this.getDefaultSettings();
    return await this.updateEventSettings(eventId, defaultSettings);
  }

  async validateSettings(settingsData: Partial<EventSettings>): Promise<{ valid: boolean; errors?: string[] }> {
    const errors: string[] = [];

    // Validate colors if provided
    const colorFields = ['primary_color', 'secondary_color', 'background_color', 'text_color'];
    colorFields.forEach(field => {
      if ((settingsData as any)[field] && !this.isValidHexColor((settingsData as any)[field])) {
        errors.push(`${field} must be a valid hex color (e.g., #007bff)`);
      }
    });

    // Validate percentage fields
    if (settingsData.payment_processing_fee_percentage !== undefined) {
      if (settingsData.payment_processing_fee_percentage < 0 || settingsData.payment_processing_fee_percentage > 100) {
        errors.push('Payment processing fee percentage must be between 0 and 100');
      }
    }

    // Validate currency
    if (settingsData.currency && !this.isValidCurrency(settingsData.currency)) {
      errors.push('Currency must be a valid 3-letter currency code');
    }

    // Validate max tickets per order
    if (settingsData.max_tickets_per_order !== undefined && settingsData.max_tickets_per_order <= 0) {
      errors.push('Max tickets per order must be greater than 0');
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined
    };
  }

  private isValidHexColor(color: string): boolean {
    return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color);
  }

  private isValidCurrency(currency: string): boolean {
    // Common currency codes - in production, you might want to use a more comprehensive list
    const validCurrencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CNY', 'INR', 'BRL', 'MXN'];
    return validCurrencies.includes(currency.toUpperCase());
  }
}


