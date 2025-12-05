import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { Image, ImageType, ImageStatus } from '../entities/image.entity';
import { HttpError } from '../../../utils/http-error';
import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';

export class ImageService {
  private imageRepository: Repository<Image>;

  constructor() {
    this.imageRepository = postgresDataSource.getRepository(Image);
  }

  async uploadImage(
    file: Express.Multer.File,
    userId: number,
    imageData: Partial<Image>
  ): Promise<Image> {
    // Create upload directories
    const uploadDir = path.join(process.cwd(), 'storage', 'images');
    const thumbnailDir = path.join(process.cwd(), 'storage', 'thumbnails');

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    if (!fs.existsSync(thumbnailDir)) {
      fs.mkdirSync(thumbnailDir, { recursive: true });
    }

    // Generate unique filename
    const { v4: uuidv4 } = await import('uuid');
    const fileExtension = path.extname(file.originalname);
    const uniqueFilename = `${uuidv4()}${fileExtension}`;
    const filePath = path.join(uploadDir, uniqueFilename);

    // Save original file
    fs.writeFileSync(filePath, file.buffer);

    try {
      // Get image metadata
      const metadata = await sharp(file.buffer).metadata();

      // Create thumbnail if image
      let thumbnailPath;
      if (file.mimetype.startsWith('image/')) {
        const thumbnailFilename = `thumb_${uniqueFilename}`;
        thumbnailPath = path.join(thumbnailDir, thumbnailFilename);

        await sharp(file.buffer)
          .resize(300, 300, {
            fit: 'inside',
            withoutEnlargement: true
          })
          .jpeg({ quality: 80 })
          .toFile(thumbnailPath);
      }

      // Create image record
      const image = this.imageRepository.create({
        ...imageData,
        filename: uniqueFilename,
        original_name: file.originalname,
        mime_type: file.mimetype,
        file_size: file.size,
        width: metadata.width,
        height: metadata.height,
        file_path: filePath,
        url: `/api/images/${uniqueFilename}`,
        thumbnail_path: thumbnailPath,
        thumbnail_url: thumbnailPath ? `/api/images/thumbnails/${path.basename(thumbnailPath)}` : undefined,
        uploaded_by: userId,
        status: ImageStatus.PROCESSING,
        metadata: {
          format: metadata.format,
          space: metadata.space,
          channels: metadata.channels,
          depth: metadata.depth,
          density: metadata.density
        }
      });

      const savedImage = await this.imageRepository.save(image);

      // Update status to active after processing
      await this.imageRepository.update(savedImage.id, { status: ImageStatus.ACTIVE });

      return await this.getImageById(savedImage.id) as Image;

    } catch (error) {
      // Clean up file on error
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      throw new HttpError(500, `Image processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getImagesByEvent(eventId: number, type?: ImageType): Promise<Image[]> {
    const where: any = { event_id: eventId };
    if (type) {
      where.type = type;
    }

    return await this.imageRepository.find({
      where,
      relations: ['event', 'uploader'],
      order: { sort_order: 'ASC', created_at: 'DESC' }
    });
  }

  async getImageById(id: number): Promise<Image | null> {
    return await this.imageRepository.findOne({
      where: { id },
      relations: ['event', 'uploader']
    });
  }

  async updateImage(id: number, updateData: Partial<Image>): Promise<Image | null> {
    const image = await this.getImageById(id);
    if (!image) return null;

    // Don't allow updating certain fields
    const { filename, file_path, file_size, uploaded_by, ...allowedUpdates } = updateData;

    Object.assign(image, allowedUpdates);
    return await this.imageRepository.save(image);
  }

  async deleteImage(id: number): Promise<boolean> {
    const image = await this.getImageById(id);
    if (!image) return false;

    try {
      // Delete files
      if (fs.existsSync(image.file_path)) {
        fs.unlinkSync(image.file_path);
      }
      if (image.thumbnail_path && fs.existsSync(image.thumbnail_path)) {
        fs.unlinkSync(image.thumbnail_path);
      }

      // Delete database record
      const result = await this.imageRepository.delete(id);
      return (result.affected ?? 0) > 0;

    } catch (error) {
      throw new HttpError(500, `Failed to delete image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getImageFile(filename: string): Promise<{ filePath: string; mimeType: string } | null> {
    const image = await this.imageRepository.findOne({
      where: { filename }
    });

    if (!image || !fs.existsSync(image.file_path)) {
      return null;
    }

    // Increment download count
    await this.imageRepository.update(image.id, {
      download_count: image.download_count + 1
    });

    return {
      filePath: image.file_path,
      mimeType: image.mime_type
    };
  }

  async getThumbnailFile(filename: string): Promise<{ filePath: string; mimeType: string } | null> {
    // Extract original filename from thumbnail filename (remove thumb_ prefix)
    const originalFilename = filename.replace(/^thumb_/, '');
    const image = await this.imageRepository.findOne({
      where: { filename: originalFilename }
    });

    if (!image || !image.thumbnail_path || !fs.existsSync(image.thumbnail_path)) {
      return null;
    }

    return {
      filePath: image.thumbnail_path,
      mimeType: 'image/jpeg' // Thumbnails are always JPEG
    };
  }

  async reorderImages(eventId: number, imageIds: number[]): Promise<boolean> {
    try {
      for (let i = 0; i < imageIds.length; i++) {
        await this.imageRepository.update(
          { id: imageIds[i], event_id: eventId },
          { sort_order: i }
        );
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  async generateImageVariants(imageId: number, sizes: { width: number; height: number; suffix: string }[]): Promise<void> {
    const image = await this.getImageById(imageId);
    if (!image || !fs.existsSync(image.file_path)) {
      throw new HttpError(404, 'Image not found');
    }

    if (!image.mime_type.startsWith('image/')) {
      throw new HttpError(400, 'File is not an image');
    }

    const baseDir = path.dirname(image.file_path);
    const baseName = path.parse(image.filename).name;
    const baseExt = path.parse(image.filename).ext;

    const variants: any = image.metadata?.variants || {};

    for (const size of sizes) {
      const variantFilename = `${baseName}_${size.suffix}${baseExt}`;
      const variantPath = path.join(baseDir, variantFilename);

      await sharp(image.file_path)
        .resize(size.width, size.height, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .jpeg({ quality: 85 })
        .toFile(variantPath);

      variants[size.suffix] = {
        filename: variantFilename,
        path: variantPath,
        url: `/api/images/${variantFilename}`,
        width: size.width,
        height: size.height
      };
    }

    // Update metadata with variants
    await this.imageRepository.update(imageId, {
      metadata: {
        ...image.metadata,
        variants
      }
    });
  }

  async getImageStats(eventId?: number): Promise<any> {
    const queryBuilder = this.imageRepository.createQueryBuilder('image');

    if (eventId) {
      queryBuilder.where('image.event_id = :eventId', { eventId });
    }

    const images = await queryBuilder.getMany();

    const totalImages = images.length;
    const totalSize = images.reduce((sum, img) => sum + Number(img.file_size), 0);

    const typeBreakdown = images.reduce((acc: any, img) => {
      acc[img.type] = (acc[img.type] || 0) + 1;
      return acc;
    }, {});

    const statusBreakdown = images.reduce((acc: any, img) => {
      acc[img.status] = (acc[img.status] || 0) + 1;
      return acc;
    }, {});

    const totalDownloads = images.reduce((sum, img) => sum + img.download_count, 0);

    return {
      total_images: totalImages,
      total_size_bytes: totalSize,
      total_size_mb: (totalSize / (1024 * 1024)).toFixed(2),
      total_downloads: totalDownloads,
      type_breakdown: typeBreakdown,
      status_breakdown: statusBreakdown,
      average_file_size: totalImages > 0 ? totalSize / totalImages : 0
    };
  }

  async bulkDeleteImages(imageIds: number[]): Promise<{ deleted: number; errors: string[] }> {
    const errors: string[] = [];
    let deleted = 0;

    for (const id of imageIds) {
      try {
        const success = await this.deleteImage(id);
        if (success) {
          deleted++;
        } else {
          errors.push(`Image ${id} not found`);
        }
      } catch (error) {
        errors.push(`Failed to delete image ${id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return { deleted, errors };
  }

  async searchImages(eventId: number, query: string, type?: ImageType): Promise<Image[]> {
    const queryBuilder = this.imageRepository
      .createQueryBuilder('image')
      .leftJoinAndSelect('image.event', 'event')
      .leftJoinAndSelect('image.uploader', 'uploader')
      .where('image.event_id = :eventId', { eventId });

    if (type) {
      queryBuilder.andWhere('image.type = :type', { type });
    }

    if (query) {
      queryBuilder.andWhere(
        '(image.original_name ILIKE :query OR image.alt_text ILIKE :query OR image.description ILIKE :query)',
        { query: `%${query}%` }
      );
    }

    return await queryBuilder
      .orderBy('image.created_at', 'DESC')
      .getMany();
  }
}