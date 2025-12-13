import { Router } from 'express';
import { TaxFeeService } from '../services/tax-fee.service';
import { TaxFeeController } from '../controllers/tax-fee.controller';

const router = Router();
const taxFeeService = new TaxFeeService();
const taxFeeController = new TaxFeeController(taxFeeService);

// Tax Management Routes
router.post('/taxes', taxFeeController.createTax);
router.put('/taxes/:id', taxFeeController.updateTax);
router.delete('/taxes/:id', taxFeeController.deleteTax);
router.get('/taxes/:id', taxFeeController.getTax);
router.get('/taxes/event/:eventId', taxFeeController.getTaxesByEvent);

// Fee Management Routes
router.post('/fees', taxFeeController.createFee);
router.put('/fees/:id', taxFeeController.updateFee);
router.delete('/fees/:id', taxFeeController.deleteFee);
router.get('/fees/:id', taxFeeController.getFee);
router.get('/fees/event/:eventId', taxFeeController.getFeesByEvent);

// Order Calculation Routes
router.post('/calculate/order', taxFeeController.calculateOrderTotal);
router.post('/calculate/preview', taxFeeController.previewCalculation);

// Settings Routes
router.get('/settings/event/:eventId', taxFeeController.getTaxFeeSettings);
router.post('/settings/event/:eventId/apply-defaults', taxFeeController.applyDefaultSettings);

// Reference Data Routes
router.get('/types/tax', taxFeeController.getTaxTypes);
router.get('/types/fee', taxFeeController.getFeeTypes);

// Bulk Operations Routes
router.post('/taxes/bulk-update', taxFeeController.bulkUpdateTaxes);
router.post('/fees/bulk-update', taxFeeController.bulkUpdateFees);

// Analytics Routes
router.get('/analytics/event/:eventId', taxFeeController.getTaxFeeAnalytics);

export default router;