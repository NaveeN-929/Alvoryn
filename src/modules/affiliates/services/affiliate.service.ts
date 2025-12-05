import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { Affiliate, CommissionType } from '../entities/affiliate.entity';

export class AffiliateService {
  private affiliateRepository: Repository<Affiliate>;

  constructor() {
    this.affiliateRepository = postgresDataSource.getRepository(Affiliate);
  }

  async createAffiliate(eventId: number, affiliateData: Partial<Affiliate>): Promise<Affiliate> {
    const affiliate = this.affiliateRepository.create({
      ...affiliateData,
      event_id: eventId,
      code: affiliateData.code?.toUpperCase()
    });
    return await this.affiliateRepository.save(affiliate);
  }

  async getAffiliates(eventId: number): Promise<Affiliate[]> {
    return await this.affiliateRepository.find({
      where: { event_id: eventId },
      order: { created_at: 'DESC' }
    });
  }

  async getAffiliate(affiliateId: number, eventId?: number): Promise<Affiliate | null> {
    const queryBuilder = this.affiliateRepository.createQueryBuilder('affiliate')
      .where('affiliate.id = :affiliateId', { affiliateId });

    if (eventId) {
      queryBuilder.andWhere('affiliate.event_id = :eventId', { eventId });
    }

    return await queryBuilder.getOne();
  }

  async getAffiliateByCode(code: string, eventId: number): Promise<Affiliate | null> {
    return await this.affiliateRepository.findOne({
      where: {
        code: code.toUpperCase(),
        event_id: eventId,
        is_active: true
      },
      relations: ['event']
    });
  }

  async updateAffiliate(affiliateId: number, eventId: number, affiliateData: Partial<Affiliate>): Promise<Affiliate | null> {
    const updateData = { ...affiliateData };
    if (updateData.code) {
      updateData.code = updateData.code.toUpperCase();
    }

    await this.affiliateRepository.update(
      { id: affiliateId, event_id: eventId },
      updateData
    );
    return await this.getAffiliate(affiliateId, eventId);
  }

  async deleteAffiliate(affiliateId: number, eventId: number): Promise<boolean> {
    const result = await this.affiliateRepository.delete({
      id: affiliateId,
      event_id: eventId
    });
    return (result.affected ?? 0) > 0;
  }

  async trackClick(code: string, eventId: number): Promise<void> {
    await this.affiliateRepository.increment(
      { code: code.toUpperCase(), event_id: eventId },
      'total_clicks',
      1
    );
  }

  async trackSale(code: string, eventId: number, saleAmount: number): Promise<void> {
    const affiliate = await this.getAffiliateByCode(code, eventId);
    if (affiliate) {
      await this.affiliateRepository.update(
        { id: affiliate.id },
        {
          total_sales: () => 'total_sales + 1',
          total_revenue: () => `total_revenue + ${saleAmount}`,
          total_commission: () => `total_commission + ${affiliate.commission_earned}`
        }
      );
    }
  }

  async getAffiliateStatistics(eventId: number): Promise<any> {
    const affiliates = await this.getAffiliates(eventId);

    const totalStats = affiliates.reduce((acc, affiliate) => {
      acc.total_clicks += affiliate.total_clicks;
      acc.total_sales += affiliate.total_sales;
      acc.total_revenue += Number(affiliate.total_revenue);
      acc.total_commission += Number(affiliate.total_commission);
      return acc;
    }, {
      total_clicks: 0,
      total_sales: 0,
      total_revenue: 0,
      total_commission: 0
    });

    return {
      ...totalStats,
      total_affiliates: affiliates.length,
      active_affiliates: affiliates.filter(a => a.is_active).length,
      average_conversion_rate: affiliates.length > 0 ?
        affiliates.reduce((sum, a) => sum + a.conversion_rate, 0) / affiliates.length : 0,
      top_performers: affiliates
        .sort((a, b) => Number(b.total_revenue) - Number(a.total_revenue))
        .slice(0, 5)
        .map(a => ({
          id: a.id,
          name: a.name,
          code: a.code,
          total_revenue: a.total_revenue,
          total_sales: a.total_sales,
          conversion_rate: a.conversion_rate
        }))
    };
  }

  async exportAffiliates(eventId: number): Promise<any[]> {
    const affiliates = await this.getAffiliates(eventId);

    return affiliates.map(affiliate => ({
      id: affiliate.id,
      name: affiliate.name,
      email: affiliate.email,
      code: affiliate.code,
      commission_type: affiliate.commission_type,
      commission_rate: affiliate.commission_rate,
      total_clicks: affiliate.total_clicks,
      total_sales: affiliate.total_sales,
      total_revenue: affiliate.total_revenue,
      total_commission: affiliate.total_commission,
      conversion_rate: affiliate.conversion_rate,
      average_order_value: affiliate.average_order_value,
      is_active: affiliate.is_active,
      created_at: affiliate.created_at
    }));
  }
}

