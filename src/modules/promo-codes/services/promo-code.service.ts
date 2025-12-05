import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { PromoCode, DiscountType, PromoCodeType } from '../entities/promo-code.entity';

export class PromoCodeService {
  private promoCodeRepository: Repository<PromoCode>;

  constructor() {
    this.promoCodeRepository = postgresDataSource.getRepository(PromoCode);
  }

  async createPromoCode(eventId: number, promoCodeData: Partial<PromoCode>): Promise<PromoCode> {
    const promoCode = this.promoCodeRepository.create({
      ...promoCodeData,
      event_id: eventId,
      code: promoCodeData.code?.toUpperCase() // Always store codes in uppercase
    });
    return await this.promoCodeRepository.save(promoCode);
  }

  async getPromoCodes(eventId: number): Promise<PromoCode[]> {
    return await this.promoCodeRepository.find({
      where: { event_id: eventId },
      order: { created_at: 'DESC' }
    });
  }

  async getPromoCode(promoCodeId: number, eventId?: number): Promise<PromoCode | null> {
    const queryBuilder = this.promoCodeRepository.createQueryBuilder('promoCode')
      .where('promoCode.id = :promoCodeId', { promoCodeId });

    if (eventId) {
      queryBuilder.andWhere('promoCode.event_id = :eventId', { eventId });
    }

    return await queryBuilder.getOne();
  }

  async getPromoCodeByCode(code: string, eventId: number): Promise<PromoCode | null> {
    return await this.promoCodeRepository.findOne({
      where: {
        code: code.toUpperCase(),
        event_id: eventId
      },
      relations: ['event']
    });
  }

  async validatePromoCode(code: string, eventId: number, orderAmount: number, productIds?: number[], isFirstOrder = false): Promise<{
    valid: boolean;
    promoCode?: PromoCode;
    discount?: number;
    error?: string;
  }> {
    const promoCode = await this.getPromoCodeByCode(code, eventId);

    if (!promoCode) {
      return { valid: false, error: 'Promo code not found' };
    }

    if (!promoCode.is_active) {
      return { valid: false, error: 'Promo code is not active' };
    }

    if (promoCode.is_expired) {
      return { valid: false, error: 'Promo code has expired' };
    }

    if (promoCode.is_usage_limit_reached) {
      return { valid: false, error: 'Promo code usage limit reached' };
    }

    if (promoCode.valid_from && new Date() < promoCode.valid_from) {
      return { valid: false, error: 'Promo code is not yet valid' };
    }

    if (promoCode.minimum_order_amount && orderAmount < promoCode.minimum_order_amount) {
      return {
        valid: false,
        error: `Minimum order amount of ${promoCode.minimum_order_amount} required`
      };
    }

    if (promoCode.is_first_order_only && !isFirstOrder) {
      return { valid: false, error: 'Promo code is only valid for first orders' };
    }

    // Check if promo code applies to the products in the order
    if (promoCode.applicable_product_ids && promoCode.applicable_product_ids.length > 0) {
      if (!productIds || !productIds.some(id => promoCode.applicable_product_ids!.includes(id))) {
        return { valid: false, error: 'Promo code is not applicable to products in your order' };
      }
    }

    const discount = promoCode.calculateDiscount(orderAmount);

    return {
      valid: true,
      promoCode,
      discount
    };
  }

  async updatePromoCode(promoCodeId: number, eventId: number, promoCodeData: Partial<PromoCode>): Promise<PromoCode | null> {
    const updateData = { ...promoCodeData };
    if (updateData.code) {
      updateData.code = updateData.code.toUpperCase();
    }

    await this.promoCodeRepository.update(
      { id: promoCodeId, event_id: eventId },
      updateData
    );
    return await this.getPromoCode(promoCodeId, eventId);
  }

  async deletePromoCode(promoCodeId: number, eventId: number): Promise<boolean> {
    const result = await this.promoCodeRepository.delete({
      id: promoCodeId,
      event_id: eventId
    });
    return (result.affected ?? 0) > 0;
  }

  async incrementUsageCount(promoCodeId: number): Promise<void> {
    await this.promoCodeRepository.increment(
      { id: promoCodeId },
      'usage_count',
      1
    );
  }

  async getPromoCodeStatistics(eventId: number): Promise<any> {
    const promoCodes = await this.getPromoCodes(eventId);

    return promoCodes.map(promoCode => ({
      id: promoCode.id,
      code: promoCode.code,
      name: promoCode.name,
      discount_type: promoCode.discount_type,
      discount_value: promoCode.discount_value,
      usage_count: promoCode.usage_count,
      usage_limit: promoCode.usage_limit,
      usage_percentage: promoCode.usage_limit ?
        Math.round((promoCode.usage_count / promoCode.usage_limit) * 100) : null,
      is_active: promoCode.is_active,
      is_expired: promoCode.is_expired,
      is_valid: promoCode.is_valid
    }));
  }

  async getActivePublicPromoCodes(eventId: number): Promise<PromoCode[]> {
    return await this.promoCodeRepository.createQueryBuilder('promoCode')
      .where('promoCode.event_id = :eventId', { eventId })
      .andWhere('promoCode.is_active = :isActive', { isActive: true })
      .andWhere('promoCode.type = :type', { type: PromoCodeType.PUBLIC })
      .andWhere('(promoCode.valid_until IS NULL OR promoCode.valid_until > :now)', { now: new Date() })
      .andWhere('(promoCode.valid_from IS NULL OR promoCode.valid_from <= :now)', { now: new Date() })
      .andWhere('(promoCode.usage_limit IS NULL OR promoCode.usage_count < promoCode.usage_limit)')
      .orderBy('promoCode.created_at', 'DESC')
      .getMany();
  }
}

