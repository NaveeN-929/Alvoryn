import { Request, Response, NextFunction } from 'express';
import { TaxFeeService } from '../services/tax-fee.service';

export class TaxFeeController {
    constructor(private readonly taxFeeService: TaxFeeService) { }


    // Tax Management
    createTax = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { eventId, ...taxData } = req.body;
            const result = await this.taxFeeService.createTax(eventId, taxData);
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    updateTax = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.taxFeeService.updateTax(parseInt(req.params.id), req.body);
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    deleteTax = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.taxFeeService.deleteTax(parseInt(req.params.id));
            res.json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    getTax = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.taxFeeService.getTaxById(parseInt(req.params.id));
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    getTaxesByEvent = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.taxFeeService.getTaxesByEvent(parseInt(req.params.eventId));
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    // Fee Management
    createFee = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { eventId, ...feeData } = req.body;
            const result = await this.taxFeeService.createFee(eventId, feeData);
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    updateFee = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.taxFeeService.updateFee(parseInt(req.params.id), req.body);
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    deleteFee = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.taxFeeService.deleteFee(parseInt(req.params.id));
            res.json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    getFee = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.taxFeeService.getFeeById(parseInt(req.params.id));
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    getFeesByEvent = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.taxFeeService.getFeesByEvent(parseInt(req.params.eventId));
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    // Order Calculation
    calculateOrderTotal = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { eventId, subtotal, ticketCount, selectedOptionalFees } = req.body;
            const result = await this.taxFeeService.calculateOrderTotals(eventId, subtotal, ticketCount, selectedOptionalFees);
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    previewCalculation = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { eventId, itemPrices, quantities, selectedOptionalFees } = req.body;
            const result = await this.taxFeeService.getOrderCalculationPreview(eventId, itemPrices, quantities, selectedOptionalFees);
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    // Settings
    getTaxFeeSettings = async (req: Request, res: Response, next: NextFunction) => {
        try {
            // TODO: Implement getTaxFeeSettings method in service
            const result = { eventId: parseInt(req.params.eventId), taxesEnabled: true, feesEnabled: true };
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    applyDefaultSettings = async (req: Request, res: Response, next: NextFunction) => {
        try {
            // TODO: Implement applyDefaultSettings method in service
            const result = { eventId: parseInt(req.params.eventId), applied: true };
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    // Reference Data
    getTaxTypes = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = this.taxFeeService.getTaxTypes();
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    getFeeTypes = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = this.taxFeeService.getFeeTypes();
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    // Bulk Operations
    bulkUpdateTaxes = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.taxFeeService.bulkUpdateTaxes(parseInt(req.params.eventId), req.body.taxes);
            const result = { updated: req.body.taxes?.length || 0 };
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    bulkUpdateFees = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.taxFeeService.bulkUpdateFees(parseInt(req.params.eventId), req.body.fees);
            const result = { updated: req.body.fees?.length || 0 };
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    // Analytics
    getTaxFeeAnalytics = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.taxFeeService.getTaxFeeStats(parseInt(req.params.eventId));
            res.json(result);
        } catch (error) {
            next(error);
        }
    };
}
