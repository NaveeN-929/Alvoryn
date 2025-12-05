import { Request, Response } from 'express';
import { CapacityService, CreateCapacityAssignmentDto, UpdateCapacityAssignmentDto, AssignProductToCapacityDto } from '../services/capacity.service';

export class CapacityController {
  private capacityService: CapacityService;

  constructor() {
    this.capacityService = new CapacityService();
  }

  createCapacityAssignment = async (req: Request, res: Response): Promise<void> => {
    try {
      const eventId = parseInt(req.params.eventId);
      const data: CreateCapacityAssignmentDto = {
        ...req.body,
        event_id: eventId
      };

      const assignment = await this.capacityService.createCapacityAssignment(data);
      res.status(201).json({
        success: true,
        data: assignment
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create capacity assignment'
      });
    }
  };

  getCapacityAssignments = async (req: Request, res: Response): Promise<void> => {
    try {
      const eventId = parseInt(req.params.eventId);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await this.capacityService.getCapacityAssignments(eventId, page, limit);
      
      res.json({
        success: true,
        data: result.data,
        pagination: {
          current_page: page,
          per_page: limit,
          total: result.total,
          last_page: Math.ceil(result.total / limit)
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to get capacity assignments'
      });
    }
  };

  getCapacityAssignment = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      const assignment = await this.capacityService.getCapacityAssignmentById(id);

      if (!assignment) {
        res.status(404).json({
          success: false,
          message: 'Capacity assignment not found'
        });
        return;
      }

      res.json({
        success: true,
        data: assignment
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to get capacity assignment'
      });
    }
  };

  updateCapacityAssignment = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      const data: UpdateCapacityAssignmentDto = req.body;

      const assignment = await this.capacityService.updateCapacityAssignment(id, data);

      if (!assignment) {
        res.status(404).json({
          success: false,
          message: 'Capacity assignment not found'
        });
        return;
      }

      res.json({
        success: true,
        data: assignment
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update capacity assignment'
      });
    }
  };

  deleteCapacityAssignment = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      const success = await this.capacityService.deleteCapacityAssignment(id);

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Capacity assignment not found'
        });
        return;
      }

      res.json({
        success: true,
        message: 'Capacity assignment deleted successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to delete capacity assignment'
      });
    }
  };

  assignProductToCapacity = async (req: Request, res: Response): Promise<void> => {
    try {
      const data: AssignProductToCapacityDto = req.body;
      const product = await this.capacityService.assignProductToCapacity(data);

      if (!product) {
        res.status(404).json({
          success: false,
          message: 'Product not found'
        });
        return;
      }

      res.json({
        success: true,
        data: product,
        message: 'Product assigned to capacity successfully'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to assign product to capacity'
      });
    }
  };

  removeProductFromCapacity = async (req: Request, res: Response): Promise<void> => {
    try {
      const productId = parseInt(req.params.productId);
      const product = await this.capacityService.removeProductFromCapacity(productId);

      if (!product) {
        res.status(404).json({
          success: false,
          message: 'Product not found'
        });
        return;
      }

      res.json({
        success: true,
        data: product,
        message: 'Product removed from capacity successfully'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to remove product from capacity'
      });
    }
  };

  getCapacityStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const eventId = parseInt(req.params.eventId);
      const stats = await this.capacityService.getCapacityStats(eventId);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to get capacity stats'
      });
    }
  };

  checkCapacityAvailability = async (req: Request, res: Response): Promise<void> => {
    try {
      const capacityAssignmentId = parseInt(req.params.id);
      const requestedQuantity = parseInt(req.query.quantity as string) || 1;

      const availability = await this.capacityService.checkCapacityAvailability(capacityAssignmentId, requestedQuantity);

      res.json({
        success: true,
        data: availability
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to check capacity availability'
      });
    }
  };
}