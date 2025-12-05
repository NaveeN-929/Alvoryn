import { Router } from 'express';
// import { authMiddleware } from '../../../middleware/auth.middleware'; // TODO: Implement auth middleware
import { HttpError } from '../../../utils/http-error';
import { ImageService } from '../services/image.service';
import { ImageType } from '../entities/image.entity';
import multer from 'multer';
import * as fs from 'fs';

const router = Router();
const imageService = new ImageService();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    // Allow images and some other file types
    const allowedMimes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'application/pdf'
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images and PDFs are allowed.'));
    }
  }
});

// Upload image
router.post('/events/:eventId/images', upload.single('image'), async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const userId = (req as any).user?.id;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  if (!userId) {
    throw new HttpError(401, 'User not authenticated');
  }

  if (!req.file) {
    throw new HttpError(400, 'No file provided');
  }

  // Validate image type
  const type = req.body.type;
  if (type && !Object.values(ImageType).includes(type)) {
    throw new HttpError(400, 'Invalid image type');
  }

  const image = await imageService.uploadImage(req.file, userId, {
    event_id: eventId,
    type: type || ImageType.OTHER,
    alt_text: req.body.alt_text,
    description: req.body.description,
    is_public: req.body.is_public === 'true'
  });

  res.status(201).json({
    success: true,
    data: image
  });
});

// Get images for event
router.get('/events/:eventId/images', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const type = req.query.type as ImageType;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const images = await imageService.getImagesByEvent(eventId, type);
  res.json({
    success: true,
    data: images
  });
});

// Get single image
router.get('/events/:eventId/images/:id', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const imageId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !imageId || isNaN(imageId)) {
    throw new HttpError(400, 'Invalid event ID or image ID');
  }

  const image = await imageService.getImageById(imageId);
  if (!image) {
    throw new HttpError(404, 'Image not found');
  }

  res.json({
    success: true,
    data: image
  });
});

// Update image
router.put('/events/:eventId/images/:id', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const imageId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !imageId || isNaN(imageId)) {
    throw new HttpError(400, 'Invalid event ID or image ID');
  }

  const image = await imageService.updateImage(imageId, req.body);
  if (!image) {
    throw new HttpError(404, 'Image not found');
  }

  res.json({
    success: true,
    data: image
  });
});

// Delete image
router.delete('/events/:eventId/images/:id', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const imageId = parseInt(req.params.id);

  if (!eventId || isNaN(eventId) || !imageId || isNaN(imageId)) {
    throw new HttpError(400, 'Invalid event ID or image ID');
  }

  const success = await imageService.deleteImage(imageId);
  if (!success) {
    throw new HttpError(404, 'Image not found');
  }

  res.json({
    success: true,
    message: 'Image deleted successfully'
  });
});

// Serve image files
router.get('/images/:filename', async (req, res) => {
  const filename = req.params.filename;

  const fileInfo = await imageService.getImageFile(filename);
  if (!fileInfo) {
    throw new HttpError(404, 'Image not found');
  }

  res.setHeader('Content-Type', fileInfo.mimeType);
  res.setHeader('Cache-Control', 'public, max-age=31536000'); // 1 year cache

  const fileStream = fs.createReadStream(fileInfo.filePath);
  fileStream.pipe(res);
});

// Serve thumbnail files
router.get('/images/thumbnails/:filename', async (req, res) => {
  const filename = req.params.filename;

  const fileInfo = await imageService.getThumbnailFile(filename);
  if (!fileInfo) {
    throw new HttpError(404, 'Thumbnail not found');
  }

  res.setHeader('Content-Type', fileInfo.mimeType);
  res.setHeader('Cache-Control', 'public, max-age=31536000'); // 1 year cache

  const fileStream = fs.createReadStream(fileInfo.filePath);
  fileStream.pipe(res);
});

// Reorder images
router.patch('/events/:eventId/images/reorder', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const { image_ids } = req.body;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  if (!Array.isArray(image_ids)) {
    throw new HttpError(400, 'image_ids must be an array');
  }

  const success = await imageService.reorderImages(eventId, image_ids);
  if (!success) {
    throw new HttpError(500, 'Failed to reorder images');
  }

  res.json({
    success: true,
    message: 'Images reordered successfully'
  });
});

// Bulk delete images
router.delete('/events/:eventId/images', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const { image_ids } = req.body;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  if (!Array.isArray(image_ids)) {
    throw new HttpError(400, 'image_ids must be an array');
  }

  const result = await imageService.bulkDeleteImages(image_ids);
  res.json({
    success: true,
    data: result,
    message: `Deleted ${result.deleted} images${result.errors.length > 0 ? ` with ${result.errors.length} errors` : ''}`
  });
});

// Search images
router.get('/events/:eventId/images/search', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const query = req.query.q as string;
  const type = req.query.type as ImageType;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const images = await imageService.searchImages(eventId, query, type);
  res.json({
    success: true,
    data: images
  });
});

// Get image statistics
router.get('/events/:eventId/images/stats', async (req, res) => {
  const eventId = parseInt(req.params.eventId);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const stats = await imageService.getImageStats(eventId);
  res.json({
    success: true,
    data: stats
  });
});

// Generate image variants
router.post('/events/:eventId/images/:id/variants', async (req, res) => {
  const eventId = parseInt(req.params.eventId);
  const imageId = parseInt(req.params.id);
  const { sizes } = req.body;

  if (!eventId || isNaN(eventId) || !imageId || isNaN(imageId)) {
    throw new HttpError(400, 'Invalid event ID or image ID');
  }

  if (!Array.isArray(sizes)) {
    throw new HttpError(400, 'sizes must be an array');
  }

  await imageService.generateImageVariants(imageId, sizes);
  res.json({
    success: true,
    message: 'Image variants generated successfully'
  });
});

export default router;