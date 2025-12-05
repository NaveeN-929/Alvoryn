import { Repository } from 'typeorm';
import { Tax, Fee } from './entities/tax-fee.entity';

export interface CreateTaxDto {
  name: string;
  type: 'percentage' | 'fixed';
  rate: number;
  is_inclusive: boolean;
  is_active: boolean;
  event_id: number;
}

export interface CreateFeeDto {
  name: string;
  type: 'per_ticket' | 'per_order' | 'percentage';
  amount: number;
  is_optional: boolean;
  is_active: boolean;
  event_id: number;
}

export interface UpdateTaxDto extends Partial<CreateTaxDto> {}
export interface UpdateFeeDto extends Partial<CreateFeeDto> {}

export class TaxFeeService {
  constructor(
    private readonly taxRepository: Repository<Tax>,
    private readonly feeRepository: Repository<Fee>
  ) {}

  async createTax(data: CreateTaxDto): Promise<Tax> {
    const tax = this.taxRepository.create(data as any);
    return await this.taxRepository.save(tax) as unknown as Tax;
  }

  async createFee(data: CreateFeeDto): Promise<Fee> {
    const fee = this.feeRepository.create(data as any);
    return await this.feeRepository.save(fee) as unknown as Fee;
  }

  async getTaxesByEvent(eventId: number): Promise<Tax[]> {
    return await this.taxRepository.find({ 
      where: { event_id: eventId },
      order: { name: 'ASC' }
    });
  }

  async getFeesByEvent(eventId: number): Promise<Fee[]> {
    return await this.feeRepository.find({ 
      where: { event_id: eventId },
      order: { name: 'ASC' }
    });
  }

  async calculateOrderTotal(eventId: number, items: Array<{ ticket_id: number; quantity: number; price: number }>): Promise<any> {
    const taxes = await this.getTaxesByEvent(eventId);
    const fees = await this.getFeesByEvent(eventId);
    
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let totalTax = 0;
    let totalFees = 0;

    // Calculate taxes
    taxes.forEach(tax => {
      if ((tax as any).is_active) {
        if (tax.type === 'percentage') {
          totalTax += (subtotal * tax.rate / 100);
        } else {
          totalTax += tax.rate;
        }
      }
    });

    // Calculate fees
    fees.forEach(fee => {
      if ((fee as any).is_active) {
        if (fee.type === 'per_ticket') {
          const totalTickets = items.reduce((sum, item) => sum + item.quantity, 0);
          totalFees += (fee.amount * totalTickets);
        } else if ((fee.type as any) === 'per_order') {
          totalFees += fee.amount;
        } else if (fee.type === 'percentage') {
          totalFees += (subtotal * fee.amount / 100);
        }
      }
    });

    return {
      subtotal,
      tax_amount: totalTax,
      fee_amount: totalFees,
      total_amount: subtotal + totalTax + totalFees,
      breakdown: {
        taxes: taxes.filter(t => (t as any).is_active),
        fees: fees.filter(f => (f as any).is_active)
      }
    };
  }
}