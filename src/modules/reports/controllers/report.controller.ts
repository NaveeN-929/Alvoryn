import { Router } from 'express';
// import { authMiddleware } from '../../../middleware/auth.middleware'; // TODO: Implement auth middleware
import { HttpError } from '../../../utils/http-error';
import { ReportService } from '../services/report.service';
import { ReportType, ReportFormat } from '../entities/report.entity';
import * as fs from 'fs';

const router = Router();
const reportService = new ReportService();

// Create report
router.post('/events/:eventId/reports', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const userId = (req as any).user?.id;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  if (!userId) {
    throw new HttpError(401, 'User not authenticated');
  }

  // Validate report type
  if (!Object.values(ReportType).includes(req.body.type)) {
    throw new HttpError(400, 'Invalid report type');
  }

  // Validate report format
  if (req.body.format && !Object.values(ReportFormat).includes(req.body.format)) {
    throw new HttpError(400, 'Invalid report format');
  }

  const report = await reportService.createReport(eventId, userId, req.body);
  res.status(201).json({
    success: true,
    data: report,
    message: 'Report generation started'
  });
});

// Get reports for event
router.get('/events/:eventId/reports', async (req, res) => {
  const eventId = parseInt(req.params.eventId);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const reports = await reportService.getReportsByEvent(eventId);
  res.json({
    success: true,
    data: reports
  });
});

// Get single report
router.get('/events/:eventId/reports/:id', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const reportId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !reportId || isNaN(reportId)) {
    throw new HttpError(400, 'Invalid event ID or report ID');
  }

  const report = await reportService.getReportById(reportId);
  if (!report) {
    throw new HttpError(404, 'Report not found');
  }

  res.json({
    success: true,
    data: report
  });
});

// Download report file
router.get('/events/:eventId/reports/:id/download', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const reportId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !reportId || isNaN(reportId)) {
    throw new HttpError(400, 'Invalid event ID or report ID');
  }

  const fileInfo = await reportService.getReportFile(reportId);
  if (!fileInfo) {
    throw new HttpError(404, 'Report file not found');
  }

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename=${fileInfo.fileName}`);

  const fileStream = fs.createReadStream(fileInfo.filePath);
  fileStream.pipe(res);
});

// Delete report
router.delete('/events/:eventId/reports/:id', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const reportId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !reportId || isNaN(reportId)) {
    throw new HttpError(400, 'Invalid event ID or report ID');
  }

  const success = await reportService.deleteReport(reportId);
  if (!success) {
    throw new HttpError(404, 'Report not found');
  }

  res.json({
    success: true,
    message: 'Report deleted successfully'
  });
});

// Get sales analytics
router.get('/events/:eventId/analytics/sales', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const userId = (req as any).user?.id;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  // Create temporary sales report
  const report = await reportService.createReport(eventId, userId, {
    name: 'Temporary Sales Analytics',
    type: ReportType.SALES,
    format: ReportFormat.JSON
  });

  // Poll for completion (in a real app, this would be handled differently)
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    const updatedReport = await reportService.getReportById(report.id);
    if (updatedReport?.status === 'completed') {
      // Clean up temporary report
      await reportService.deleteReport(report.id);

      return res.json({
        success: true,
        data: updatedReport.data
      });
    }

    if (updatedReport?.status === 'failed') {
      await reportService.deleteReport(report.id);
      throw new HttpError(500, 'Failed to generate analytics data');
    }

    await new Promise(resolve => setTimeout(resolve, 500));
    attempts++;
  }

  throw new HttpError(408, 'Analytics generation timed out');
});

// Get attendance analytics
router.get('/events/:eventId/analytics/attendance', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const userId = (req as any).user?.id;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  // Create temporary attendance report
  const report = await reportService.createReport(eventId, userId, {
    name: 'Temporary Attendance Analytics',
    type: ReportType.ATTENDANCE,
    format: ReportFormat.JSON
  });

  // Poll for completion (simplified for demo)
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    const updatedReport = await reportService.getReportById(report.id);
    if (updatedReport?.status === 'completed') {
      await reportService.deleteReport(report.id);

      return res.json({
        success: true,
        data: updatedReport.data
      });
    }

    if (updatedReport?.status === 'failed') {
      await reportService.deleteReport(report.id);
      throw new HttpError(500, 'Failed to generate analytics data');
    }

    await new Promise(resolve => setTimeout(resolve, 500));
    attempts++;
  }

  throw new HttpError(408, 'Analytics generation timed out');
});

// Get revenue analytics
router.get('/events/:eventId/analytics/revenue', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const userId = (req as any).user?.id;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const report = await reportService.createReport(eventId, userId, {
    name: 'Temporary Revenue Analytics',
    type: ReportType.REVENUE,
    format: ReportFormat.JSON
  });

  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    const updatedReport = await reportService.getReportById(report.id);
    if (updatedReport?.status === 'completed') {
      await reportService.deleteReport(report.id);

      return res.json({
        success: true,
        data: updatedReport.data
      });
    }

    if (updatedReport?.status === 'failed') {
      await reportService.deleteReport(report.id);
      throw new HttpError(500, 'Failed to generate analytics data');
    }

    await new Promise(resolve => setTimeout(resolve, 500));
    attempts++;
  }

  throw new HttpError(408, 'Analytics generation timed out');
});

export default router;