import { Router } from 'express';
import { CapacityController } from '../controllers/capacity.controller';

const router = Router();
const capacityController = new CapacityController();

// Capacity Assignment Routes
router.post('/events/:eventId/capacity-assignments', capacityController.createCapacityAssignment);
router.get('/events/:eventId/capacity-assignments', capacityController.getCapacityAssignments);
router.get('/events/:eventId/capacity-assignments/:id', capacityController.getCapacityAssignment);
router.put('/events/:eventId/capacity-assignments/:id', capacityController.updateCapacityAssignment);
router.delete('/events/:eventId/capacity-assignments/:id', capacityController.deleteCapacityAssignment);

// Product Assignment Routes
router.post('/capacity-assignments/assign-product', capacityController.assignProductToCapacity);
router.delete('/products/:productId/capacity-assignment', capacityController.removeProductFromCapacity);

// Stats and Availability
router.get('/events/:eventId/capacity-stats', capacityController.getCapacityStats);
router.get('/capacity-assignments/:id/availability', capacityController.checkCapacityAvailability);

export { router as capacityRoutes };