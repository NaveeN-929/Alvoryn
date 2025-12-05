import { Request, Response } from 'express';
import { CheckInService, CreateCheckInListDto, UpdateCheckInListDto, CreateCheckInDto } from '../services/check-in.service';

export class CheckInController {
  private checkInService: CheckInService;

  constructor() {
    this.checkInService = new CheckInService();
  }

  // Check-in List Endpoints
  createCheckInList = async (req: Request, res: Response): Promise<void> => {
    try {
      const eventId = parseInt(req.params.eventId);
      const data: CreateCheckInListDto = {
        ...req.body,
        event_id: eventId
      };

      const checkInList = await this.checkInService.createCheckInList(data);
      res.status(201).json({
        success: true,
        data: checkInList
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create check-in list'
      });
    }
  };

  getCheckInLists = async (req: Request, res: Response): Promise<void> => {
    try {
      const eventId = parseInt(req.params.eventId);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await this.checkInService.getCheckInLists(eventId, page, limit);
      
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
        message: error instanceof Error ? error.message : 'Failed to get check-in lists'
      });
    }
  };

  getCheckInList = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      const checkInList = await this.checkInService.getCheckInListById(id);

      if (!checkInList) {
        res.status(404).json({
          success: false,
          message: 'Check-in list not found'
        });
        return;
      }

      res.json({
        success: true,
        data: checkInList
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to get check-in list'
      });
    }
  };

  updateCheckInList = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      const data: UpdateCheckInListDto = req.body;

      const checkInList = await this.checkInService.updateCheckInList(id, data);

      if (!checkInList) {
        res.status(404).json({
          success: false,
          message: 'Check-in list not found'
        });
        return;
      }

      res.json({
        success: true,
        data: checkInList
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update check-in list'
      });
    }
  };

  deleteCheckInList = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      const success = await this.checkInService.deleteCheckInList(id);

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Check-in list not found'
        });
        return;
      }

      res.json({
        success: true,
        message: 'Check-in list deleted successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to delete check-in list'
      });
    }
  };

  // Check-in Operations
  checkInAttendee = async (req: Request, res: Response): Promise<void> => {
    try {
      const data: CreateCheckInDto = {
        ...req.body,
        checked_in_by: req.user?.id || 1 // Get from authenticated user
      };

      const checkIn = await this.checkInService.checkInAttendee(data);
      res.status(201).json({
        success: true,
        data: checkIn
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to check in attendee'
      });
    }
  };

  getCheckIns = async (req: Request, res: Response): Promise<void> => {
    try {
      const checkInListId = parseInt(req.params.checkInListId);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await this.checkInService.getCheckIns(checkInListId, page, limit);
      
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
        message: error instanceof Error ? error.message : 'Failed to get check-ins'
      });
    }
  };

  undoCheckIn = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      const success = await this.checkInService.undoCheckIn(id);

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Check-in not found'
        });
        return;
      }

      res.json({
        success: true,
        message: 'Check-in undone successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to undo check-in'
      });
    }
  };

  getEventCheckInStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const eventId = parseInt(req.params.eventId);
      const stats = await this.checkInService.getEventCheckInStats(eventId);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to get check-in stats'
      });
    }
  };
}