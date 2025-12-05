import { Request, Response } from 'express';
import { AttendeeService } from '../services/attendee.service';
import { AttendeeStatus } from '../entities/attendee.entity';
import { asyncHandler } from '../../../utils/async-handler';
import { AuthenticatedRequest } from '../../../middlewares/auth.middleware';

const attendeeService = new AttendeeService();

export const listAttendees = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { event_id } = req.params;
  const { status, checked_in } = req.query;

  const attendees = await attendeeService.list({
    eventId: event_id ? parseInt(event_id) : undefined,
    status: status as AttendeeStatus,
    checkedIn: checked_in === 'true' ? true : checked_in === 'false' ? false : undefined
  });

  res.json({
    status: 'success',
    data: {
      attendees
    }
  });
});

export const getAttendee = asyncHandler(async (req: Request, res: Response) => {
  const { attendee_id } = req.params;
  const attendee = await attendeeService.findById(parseInt(attendee_id));

  if (!attendee) {
    return res.status(404).json({
      status: 'error',
      message: 'Attendee not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      attendee
    }
  });
});

export const getAttendeePublic = asyncHandler(async (req: Request, res: Response) => {
  const { public_id } = req.params;
  const attendee = await attendeeService.findByPublicId(public_id);

  if (!attendee) {
    return res.status(404).json({
      status: 'error',
      message: 'Attendee not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      attendee
    }
  });
});

export const createAttendee = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const attendeeData = {
    ...req.body,
    event_id: parseInt(event_id)
  };

  const attendee = await attendeeService.create(attendeeData);

  res.status(201).json({
    status: 'success',
    data: {
      attendee
    }
  });
});

export const updateAttendee = asyncHandler(async (req: Request, res: Response) => {
  const { attendee_id } = req.params;
  const attendee = await attendeeService.update(parseInt(attendee_id), req.body);

  res.json({
    status: 'success',
    data: {
      attendee
    }
  });
});

export const checkInAttendee = asyncHandler(async (req: Request, res: Response) => {
  const { attendee_id } = req.params;
  const attendee = await attendeeService.checkIn(parseInt(attendee_id));

  res.json({
    status: 'success',
    data: {
      attendee
    }
  });
});

export const undoCheckIn = asyncHandler(async (req: Request, res: Response) => {
  const { attendee_id } = req.params;
  const attendee = await attendeeService.undoCheckIn(parseInt(attendee_id));

  res.json({
    status: 'success',
    data: {
      attendee
    }
  });
});

export const getAttendeeStats = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const stats = await attendeeService.getEventStats(parseInt(event_id));

  res.json({
    status: 'success',
    data: {
      stats
    }
  });
});

export const exportAttendees = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const { format = 'csv' } = req.query;

  const attendees = await attendeeService.exportAttendees(parseInt(event_id));

  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="attendees-${event_id}.csv"`);

    // Convert to CSV format
    const headers = ['ID', 'First Name', 'Last Name', 'Email', 'Phone', 'Product', 'Status', 'Checked In', 'Created At'];
    const csvRows = [headers.join(',')];

    attendees.forEach(attendee => {
      const row = [
        attendee.id,
        `"${attendee.first_name}"`,
        `"${attendee.last_name}"`,
        attendee.email,
        attendee.phone || '',
        `"${attendee.product?.title || ''}"`,
        attendee.status,
        attendee.is_checked_in ? 'Yes' : 'No',
        attendee.created_at
      ];
      csvRows.push(row.join(','));
    });

    res.send(csvRows.join('\n'));
  } else {
    res.json({
      status: 'success',
      data: attendees
    });
  }
});

export const resendTicket = asyncHandler(async (req: Request, res: Response) => {
  const { event_id, attendee_id } = req.params;

  const success = await attendeeService.resendTicket(parseInt(attendee_id), parseInt(event_id));

  if (!success) {
    return res.status(404).json({
      status: 'error',
      message: 'Attendee not found or ticket could not be sent'
    });
  }

  res.json({
    status: 'success',
    message: 'Ticket resent successfully'
  });
});

