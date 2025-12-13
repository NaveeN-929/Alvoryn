import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { Tax, Fee, TaxType, FeeType, TaxFeeStatus } from '../entities/tax-fee.entity';
import { HttpError } from '../../../utils/http-error';

export interface TaxCalculationResult {
  tax_amount: number;
  tax_rate: number;
  tax_name: string;
  is_inclusive: boolean;
}

export interface FeeCalculationResult {
  fee_amount: number;
  fee_name: string;
  fee_type: FeeType;
  is_optional: boolean;
}

export interface OrderCalculation {
  subtotal: number;
  tax_total: number;
  fee_total: number;
  total: number;
  tax_breakdown: TaxCalculationResult[];
  fee_breakdown: FeeCalculationResult[];
}

export class TaxFeeService {
  private taxRepository: Repository<Tax>;
  private feeRepository: Repository<Fee>;

  constructor() {
    this.taxRepository = postgresDataSource.getRepository(Tax);
    this.feeRepository = postgresDataSource.getRepository(Fee);
  }

  // Tax Management
  async createTax(eventId: number, taxData: Partial<Tax>): Promise<Tax> {
    const tax = this.taxRepository.create({
      ...taxData,
      event_id: eventId
    });

    return await this.taxRepository.save(tax);
  }

  async getTaxesByEvent(eventId: number): Promise<Tax[]> {
    return await this.taxRepository.find({
      where: { event_id: eventId },
      order: { sort_order: 'ASC', created_at: 'DESC' }
    });
  }

  async getTaxById(id: number): Promise<Tax | null> {
    return await this.taxRepository.findOne({
      where: { id },
      relations: ['event']
    });
  }

  async updateTax(id: number, updateData: Partial<Tax>): Promise<Tax | null> {
    const tax = await this.getTaxById(id);
    if (!tax) return null;

    Object.assign(tax, updateData);
    return await this.taxRepository.save(tax);
  }

  async deleteTax(id: number): Promise<boolean> {
    const result = await this.taxRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  // Fee Management
  async createFee(eventId: number, feeData: Partial<Fee>): Promise<Fee> {
    const fee = this.feeRepository.create({
      ...feeData,
      event_id: eventId
    });

    return await this.feeRepository.save(fee);
  }

  async getFeesByEvent(eventId: number): Promise<Fee[]> {
    return await this.feeRepository.find({
      where: { event_id: eventId },
      order: { sort_order: 'ASC', created_at: 'DESC' }
    });
  }

  async getFeeById(id: number): Promise<Fee | null> {
    return await this.feeRepository.findOne({
      where: { id },
      relations: ['event']
    });
  }

  async updateFee(id: number, updateData: Partial<Fee>): Promise<Fee | null> {
    const fee = await this.getFeeById(id);
    if (!fee) return null;

    Object.assign(fee, updateData);
    return await this.feeRepository.save(fee);
  }

  async deleteFee(id: number): Promise<boolean> {
    const result = await this.feeRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  // Calculation Methods
  async calculateOrderTotals(
    eventId: number,
    subtotal: number,
    ticketCount: number = 1,
    selectedOptionalFees: number[] = []
  ): Promise<OrderCalculation> {
    const taxes = await this.getActiveTaxes(eventId);
    const fees = await this.getActiveFees(eventId);

    let taxTotal = 0;
    let feeTotal = 0;
    const taxBreakdown: TaxCalculationResult[] = [];
    const feeBreakdown: FeeCalculationResult[] = [];

    // Calculate taxes
    for (const tax of taxes) {
      const taxResult = this.calculateTax(subtotal, tax);
      taxBreakdown.push(taxResult);
      taxTotal += taxResult.tax_amount;
    }

    // Calculate fees
    for (const fee of fees) {
      // Skip optional fees that weren't selected
      if (fee.is_optional && !selectedOptionalFees.includes(fee.id)) {
        continue;
      }

      // Check minimum order value
      if (fee.minimum_order_value && subtotal < fee.minimum_order_value) {
        continue;
      }

      const feeResult = this.calculateFee(subtotal, ticketCount, fee);
      feeBreakdown.push(feeResult);
      feeTotal += feeResult.fee_amount;
    }

    const total = subtotal + taxTotal + feeTotal;

    return {
      subtotal,
      tax_total: taxTotal,
      fee_total: feeTotal,
      total,
      tax_breakdown: taxBreakdown,
      fee_breakdown: feeBreakdown
    };
  }

  private calculateTax(subtotal: number, tax: Tax): TaxCalculationResult {
    let taxAmount = 0;

    if (tax.type === TaxType.PERCENTAGE) {
      if (tax.is_inclusive) {
        // Tax is already included in the price
        taxAmount = (subtotal * tax.rate) / (100 + tax.rate);
      } else {
        // Tax is added on top
        taxAmount = (subtotal * tax.rate) / 100;
      }
    } else {
      // Fixed tax amount
      taxAmount = tax.rate;
    }

    return {
      tax_amount: Math.round(taxAmount * 100) / 100, // Round to 2 decimal places
      tax_rate: tax.rate,
      tax_name: tax.name,
      is_inclusive: tax.is_inclusive
    };
  }

  private calculateFee(subtotal: number, ticketCount: number, fee: Fee): FeeCalculationResult {
    let feeAmount = 0;

    switch (fee.type) {
      case FeeType.PERCENTAGE:
        feeAmount = (subtotal * fee.amount) / 100;
        break;
      case FeeType.FIXED:
        feeAmount = fee.amount;
        break;
      case FeeType.PER_TICKET:
        feeAmount = fee.amount * ticketCount;
        break;
    }

    // Apply maximum fee limit if set
    if (fee.maximum_fee_amount && feeAmount > fee.maximum_fee_amount) {
      feeAmount = fee.maximum_fee_amount;
    }

    return {
      fee_amount: Math.round(feeAmount * 100) / 100, // Round to 2 decimal places
      fee_name: fee.name,
      fee_type: fee.type,
      is_optional: fee.is_optional
    };
  }

  private async getActiveTaxes(eventId: number): Promise<Tax[]> {
    return await this.taxRepository.find({
      where: {
        event_id: eventId,
        status: TaxFeeStatus.ACTIVE
      },
      order: { sort_order: 'ASC' }
    });
  }

  private async getActiveFees(eventId: number): Promise<Fee[]> {
    return await this.feeRepository.find({
      where: {
        event_id: eventId,
        status: TaxFeeStatus.ACTIVE
      },
      order: { sort_order: 'ASC' }
    });
  }

  async reorderTaxes(eventId: number, taxIds: number[]): Promise<boolean> {
    try {
      for (let i = 0; i < taxIds.length; i++) {
        await this.taxRepository.update(
          { id: taxIds[i], event_id: eventId },
          { sort_order: i }
        );
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  async reorderFees(eventId: number, feeIds: number[]): Promise<boolean> {
    try {
      for (let i = 0; i < feeIds.length; i++) {
        await this.feeRepository.update(
          { id: feeIds[i], event_id: eventId },
          { sort_order: i }
        );
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  async getOrderCalculationPreview(
    eventId: number,
    itemPrices: number[],
    quantities: number[],
    selectedOptionalFees: number[] = []
  ): Promise<OrderCalculation> {
    if (itemPrices.length !== quantities.length) {
      throw new HttpError(400, 'Item prices and quantities arrays must have the same length');
    }

    const subtotal = itemPrices.reduce((sum, price, index) => {
      return sum + (price * quantities[index]);
    }, 0);

    const totalTickets = quantities.reduce((sum, qty) => sum + qty, 0);

    return await this.calculateOrderTotals(eventId, subtotal, totalTickets, selectedOptionalFees);
  }

  async getTaxFeeStats(eventId: number): Promise<any> {
    const taxes = await this.getTaxesByEvent(eventId);
    const fees = await this.getFeesByEvent(eventId);

    return {
      total_taxes: taxes.length,
      active_taxes: taxes.filter(t => t.status === TaxFeeStatus.ACTIVE).length,
      total_fees: fees.length,
      active_fees: fees.filter(f => f.status === TaxFeeStatus.ACTIVE).length,
      optional_fees: fees.filter(f => f.is_optional).length,
      refundable_fees: fees.filter(f => f.is_refundable).length
    };
  }
  async bulkUpdateTaxes(eventId: number, taxes: Array<{ id: number } & Partial<Tax>>): Promise<void> {
    for (const tax of taxes) {
      if (tax.id) {
        await this.taxRepository.update({ id: tax.id, event_id: eventId }, tax);
      }
    }
  }

  async bulkUpdateFees(eventId: number, fees: Array<{ id: number } & Partial<Fee>>): Promise<void> {
    for (const fee of fees) {
      if (fee.id) {
        await this.feeRepository.update({ id: fee.id, event_id: eventId }, fee);
      }
    }
  }

  getTaxTypes(): string[] {
    return Object.values(TaxType);
  }

  getFeeTypes(): string[] {
    return Object.values(FeeType);
  }
}