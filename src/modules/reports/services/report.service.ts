import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { Report, ReportType, ReportFormat, ReportStatus } from '../entities/report.entity';
import { AttendeeEntity } from '../../attendees/entities/attendee.entity';
import { OrderEntity } from '../../orders/entities/order.entity';
import { EventEntity } from '../../events/entities/event.entity';
import { HttpError } from '../../../utils/http-error';
import * as fs from 'fs';
import * as path from 'path';
import { createObjectCsvWriter } from 'csv-writer';

export class ReportService {
  private reportRepository: Repository<Report>;
  private attendeeRepository: Repository<AttendeeEntity>;
  private orderRepository: Repository<OrderEntity>;
  private eventRepository: Repository<EventEntity>;

  constructor() {
    this.reportRepository = postgresDataSource.getRepository(Report);
    this.attendeeRepository = postgresDataSource.getRepository(AttendeeEntity);
    this.orderRepository = postgresDataSource.getRepository(OrderEntity);
    this.eventRepository = postgresDataSource.getRepository(EventEntity);
  }

  async createReport(eventId: number, userId: number, reportData: Partial<Report>): Promise<Report> {
    const report = this.reportRepository.create({
      ...reportData,
      event_id: eventId,
      created_by: userId,
      status: ReportStatus.PENDING
    });

    const savedReport = await this.reportRepository.save(report);

    // Generate report asynchronously
    this.generateReportAsync(savedReport.id);

    return savedReport;
  }

  async getReportsByEvent(eventId: number): Promise<Report[]> {
    return await this.reportRepository.find({
      where: { event_id: eventId },
      relations: ['event', 'creator'],
      order: { created_at: 'DESC' }
    });
  }

  async getReportById(id: number): Promise<Report | null> {
    return await this.reportRepository.findOne({
      where: { id },
      relations: ['event', 'creator']
    });
  }

  async deleteReport(id: number): Promise<boolean> {
    const report = await this.getReportById(id);
    if (!report) return false;

    // Delete file if exists
    if (report.file_path && fs.existsSync(report.file_path)) {
      fs.unlinkSync(report.file_path);
    }

    const result = await this.reportRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  private async generateReportAsync(reportId: number): Promise<void> {
    try {
      const report = await this.getReportById(reportId);
      if (!report) return;

      await this.reportRepository.update(reportId, { status: ReportStatus.PROCESSING });

      let reportData;
      switch (report.type) {
        case ReportType.SALES:
          reportData = await this.generateSalesReport(report.event_id, report.date_from, report.date_to);
          break;
        case ReportType.ATTENDANCE:
          reportData = await this.generateAttendanceReport(report.event_id, report.date_from, report.date_to);
          break;
        case ReportType.REVENUE:
          reportData = await this.generateRevenueReport(report.event_id, report.date_from, report.date_to);
          break;
        case ReportType.CONVERSION:
          reportData = await this.generateConversionReport(report.event_id, report.date_from, report.date_to);
          break;
        case ReportType.TRAFFIC:
          reportData = await this.generateTrafficReport(report.event_id, report.date_from, report.date_to);
          break;
        default:
          throw new Error('Unknown report type');
      }

      let filePath;
      if (report.format !== ReportFormat.JSON) {
        filePath = await this.saveReportToFile(reportData, report.format, reportId);
      }

      await this.reportRepository.update(reportId, {
        status: ReportStatus.COMPLETED,
        data: report.format === ReportFormat.JSON ? reportData : null,
        file_path: filePath,
        file_size: filePath ? fs.statSync(filePath).size : 0,
        generated_at: new Date(),
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      });

    } catch (error) {
      await this.reportRepository.update(reportId, {
        status: ReportStatus.FAILED,
        data: { error: error instanceof Error ? error.message : 'Unknown error' } as any
      });
    }
  }

  private async generateSalesReport(eventId: number, dateFrom?: Date, dateTo?: Date): Promise<any> {
    const queryBuilder = this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.items', 'items')
      .leftJoinAndSelect('items.product', 'product')
      .where('order.event_id = :eventId', { eventId });

    if (dateFrom) {
      queryBuilder.andWhere('order.created_at >= :dateFrom', { dateFrom });
    }
    if (dateTo) {
      queryBuilder.andWhere('order.created_at <= :dateTo', { dateTo });
    }

    const orders = await queryBuilder.getMany();

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + order.total_gross, 0);
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const productSales = orders.flatMap(order => order.items || []).reduce((acc: any, item) => {
      if (!acc[item.product_id]) {
        acc[item.product_id] = {
          product_id: item.product_id,
          product_name: item.product?.title || 'Unknown',
          quantity_sold: 0,
          revenue: 0
        };
      }
      acc[item.product_id].quantity_sold += item.quantity;
      acc[item.product_id].revenue += item.total_gross;
      return acc;
    }, {});

    const dailySales = orders.reduce((acc: any, order) => {
      const date = order.created_at.toISOString().split('T')[0];
      if (!acc[date]) {
        acc[date] = { date, orders: 0, revenue: 0 };
      }
      acc[date].orders += 1;
      acc[date].revenue += order.total_gross;
      return acc;
    }, {});

    return {
      summary: {
        total_orders: totalOrders,
        total_revenue: totalRevenue,
        average_order_value: averageOrderValue
      },
      product_sales: Object.values(productSales),
      daily_sales: Object.values(dailySales),
      orders: orders
    };
  }

  private async generateAttendanceReport(eventId: number, dateFrom?: Date, dateTo?: Date): Promise<any> {
    const queryBuilder = this.attendeeRepository
      .createQueryBuilder('attendee')
      .leftJoinAndSelect('attendee.event', 'event')
      .leftJoinAndSelect('attendee.product', 'product')
      .where('attendee.event_id = :eventId', { eventId });

    if (dateFrom) {
      queryBuilder.andWhere('attendee.created_at >= :dateFrom', { dateFrom });
    }
    if (dateTo) {
      queryBuilder.andWhere('attendee.created_at <= :dateTo', { dateTo });
    }

    const attendees = await queryBuilder.getMany();

    const totalAttendees = attendees.length;
    const checkedInAttendees = attendees.filter(a => a.checked_in_at).length;
    const checkInRate = totalAttendees > 0 ? (checkedInAttendees / totalAttendees) * 100 : 0;

    const attendeesByProduct = attendees.reduce((acc: any, attendee) => {
      if (!acc[attendee.product_id]) {
        acc[attendee.product_id] = {
          product_id: attendee.product_id,
          product_name: attendee.product?.title || 'Unknown',
          total_attendees: 0,
          checked_in: 0
        };
      }
      acc[attendee.product_id].total_attendees += 1;
      if (attendee.checked_in_at) {
        acc[attendee.product_id].checked_in += 1;
      }
      return acc;
    }, {});

    const dailyCheckIns = attendees
      .filter(a => a.checked_in_at)
      .reduce((acc: any, attendee) => {
        const date = attendee.checked_in_at!.toISOString().split('T')[0];
        if (!acc[date]) {
          acc[date] = { date, check_ins: 0 };
        }
        acc[date].check_ins += 1;
        return acc;
      }, {});

    return {
      summary: {
        total_attendees: totalAttendees,
        checked_in_attendees: checkedInAttendees,
        check_in_rate: checkInRate,
        pending_check_ins: totalAttendees - checkedInAttendees
      },
      product_attendance: Object.values(attendeesByProduct),
      daily_check_ins: Object.values(dailyCheckIns),
      attendees: attendees
    };
  }

  private async generateRevenueReport(eventId: number, dateFrom?: Date, dateTo?: Date): Promise<any> {
    const orders = await this.orderRepository.find({
      where: { event_id: eventId },
      relations: ['items', 'items.product']
    });

    const totalRevenue = orders.reduce((sum, order) => sum + order.total_gross, 0);
    const totalTax = orders.reduce((sum, order) => sum + order.total_tax, 0);
    const totalFees = orders.reduce((sum, order) => sum + order.total_fees, 0);
    const totalDiscount = orders.reduce((sum, order) => sum + order.total_discount, 0);
    const netRevenue = totalRevenue - totalTax - totalFees;

    const revenueByMonth = orders.reduce((acc: any, order) => {
      const month = order.created_at.toISOString().substring(0, 7); // YYYY-MM
      if (!acc[month]) {
        acc[month] = { month, revenue: 0, orders: 0 };
      }
      acc[month].revenue += order.total_gross;
      acc[month].orders += 1;
      return acc;
    }, {});

    return {
      summary: {
        total_revenue: totalRevenue,
        net_revenue: netRevenue,
        total_tax: totalTax,
        total_fees: totalFees,
        total_discount: totalDiscount,
        average_order_value: orders.length > 0 ? totalRevenue / orders.length : 0
      },
      monthly_revenue: Object.values(revenueByMonth),
      payment_methods: this.analyzePaymentMethods(orders),
      refunds: this.analyzeRefunds(orders)
    };
  }

  private async generateConversionReport(eventId: number, dateFrom?: Date, dateTo?: Date): Promise<any> {
    // This would typically involve tracking page views, cart additions, etc.
    // For now, we'll provide a basic conversion analysis based on orders

    const orders = await this.orderRepository.find({
      where: { event_id: eventId },
      relations: ['items']
    });

    const completedOrders = orders.filter(order => order.status === 'completed').length;
    const totalOrders = orders.length;
    const conversionRate = totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0;

    return {
      summary: {
        total_orders: totalOrders,
        completed_orders: completedOrders,
        conversion_rate: conversionRate,
        abandoned_orders: totalOrders - completedOrders
      },
      funnel_analysis: {
        // This would be expanded with actual funnel tracking
        cart_additions: totalOrders,
        checkout_started: totalOrders,
        payment_completed: completedOrders
      }
    };
  }

  private async generateTrafficReport(eventId: number, dateFrom?: Date, dateTo?: Date): Promise<any> {
    // This would typically integrate with analytics services
    // For now, we'll provide a placeholder structure

    return {
      summary: {
        page_views: 0,
        unique_visitors: 0,
        bounce_rate: 0,
        average_session_duration: 0
      },
      traffic_sources: [],
      popular_pages: [],
      device_breakdown: {
        desktop: 0,
        mobile: 0,
        tablet: 0
      }
    };
  }

  private analyzePaymentMethods(orders: OrderEntity[]): any[] {
    const paymentMethods = orders.reduce((acc: any, order) => {
      const method = order.payment_method || 'unknown';
      if (!acc[method]) {
        acc[method] = { method, count: 0, revenue: 0 };
      }
      acc[method].count += 1;
      acc[method].revenue += order.total_gross;
      return acc;
    }, {});

    return Object.values(paymentMethods);
  }

  private analyzeRefunds(orders: OrderEntity[]): any {
    const refundedOrders = orders.filter(order => order.refund_amount > 0);
    const totalRefunded = refundedOrders.reduce((sum, order) => sum + order.refund_amount, 0);
    const refundRate = orders.length > 0 ? (refundedOrders.length / orders.length) * 100 : 0;

    return {
      total_refunded: totalRefunded,
      refund_count: refundedOrders.length,
      refund_rate: refundRate
    };
  }

  private async saveReportToFile(data: any, format: ReportFormat, reportId: number): Promise<string> {
    const reportsDir = path.join(process.cwd(), 'storage', 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const fileName = `report_${reportId}_${Date.now()}.${format.toLowerCase()}`;
    const filePath = path.join(reportsDir, fileName);

    switch (format) {
      case ReportFormat.CSV:
        await this.saveAsCSV(data, filePath);
        break;
      case ReportFormat.PDF:
        // Would implement PDF generation here
        throw new Error('PDF format not yet implemented');
      case ReportFormat.EXCEL:
        // Would implement Excel generation here
        throw new Error('Excel format not yet implemented');
      default:
        throw new Error('Unsupported format');
    }

    return filePath;
  }

  private async saveAsCSV(data: any, filePath: string): Promise<void> {
    // Convert nested data structure to flat CSV format
    const csvData = this.flattenDataForCSV(data);

    if (csvData.length === 0) {
      throw new Error('No data to export');
    }

    const headers = Object.keys(csvData[0]).map(key => ({ id: key, title: key }));
    const csvWriter = createObjectCsvWriter({
      path: filePath,
      header: headers
    });

    await csvWriter.writeRecords(csvData);
  }

  private flattenDataForCSV(data: any): any[] {
    // This is a simplified flattening - would need to be more sophisticated
    if (Array.isArray(data)) {
      return data.map(item => this.flattenObject(item));
    } else if (data.orders && Array.isArray(data.orders)) {
      return data.orders.map((item: any) => this.flattenObject(item));
    } else if (data.attendees && Array.isArray(data.attendees)) {
      return data.attendees.map((item: any) => this.flattenObject(item));
    }

    return [this.flattenObject(data)];
  }

  private flattenObject(obj: any, prefix: string = ''): any {
    const flattened: any = {};

    for (const key in obj) {
      if (obj[key] === null || obj[key] === undefined) {
        flattened[prefix + key] = '';
      } else if (typeof obj[key] === 'object' && !Array.isArray(obj[key]) && !(obj[key] instanceof Date)) {
        Object.assign(flattened, this.flattenObject(obj[key], prefix + key + '_'));
      } else {
        flattened[prefix + key] = obj[key];
      }
    }

    return flattened;
  }

  async getReportFile(reportId: number): Promise<{ filePath: string; fileName: string } | null> {
    const report = await this.getReportById(reportId);
    if (!report || !report.file_path || !fs.existsSync(report.file_path)) {
      return null;
    }

    return {
      filePath: report.file_path,
      fileName: path.basename(report.file_path)
    };
  }
}