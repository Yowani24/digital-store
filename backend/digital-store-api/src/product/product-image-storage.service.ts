import { randomUUID } from 'node:crypto';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const PRODUCT_IMAGE_BUCKET = 'digital-store-products-images';
export const MAX_PRODUCT_IMAGES = 10;
export const MAX_PRODUCT_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const PRODUCT_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

export interface ProductImageFile {
  buffer: Buffer;
  mimetype: string;
}

const FILE_EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

@Injectable()
export class ProductImageStorageService {
  private readonly logger = new Logger(ProductImageStorageService.name);
  private client: SupabaseClient | null = null;

  constructor(private readonly configService: ConfigService) {}

  async uploadProductImages(files: readonly ProductImageFile[]) {
    if (files.length === 0) return [];

    const bucket = this.getClient().storage.from(PRODUCT_IMAGE_BUCKET);
    const uploadedPaths: string[] = [];

    try {
      for (const file of files) {
        const extension = FILE_EXTENSION_BY_MIME_TYPE[file.mimetype];
        if (!extension) {
          throw new InternalServerErrorException(
            'Unsupported product image format',
          );
        }

        const path = `products/${randomUUID()}.${extension}`;
        const { error } = await bucket.upload(path, file.buffer, {
          cacheControl: '31536000',
          contentType: file.mimetype,
          upsert: false,
        });

        if (error) {
          this.logger.error(`Supabase image upload failed: ${error.message}`);
          throw new InternalServerErrorException(
            'Failed to upload product images',
          );
        }

        uploadedPaths.push(path);
      }

      return uploadedPaths.map(
        (path) => bucket.getPublicUrl(path).data.publicUrl,
      );
    } catch (error) {
      if (uploadedPaths.length > 0) {
        try {
          const { error: cleanupError } = await bucket.remove(uploadedPaths);
          if (cleanupError) {
            this.logger.error(
              `Failed to clean up uploaded product images: ${cleanupError.message}`,
            );
          }
        } catch (cleanupError) {
          this.logger.error(
            'Failed to clean up uploaded product images',
            cleanupError,
          );
        }
      }
      throw error;
    }
  }

  async removeProductImages(imageUrls: readonly string[]) {
    if (imageUrls.length === 0) return;

    const imagePaths = imageUrls.map((imageUrl) =>
      this.getStoragePath(imageUrl),
    );
    const { error } = await this.getClient()
      .storage.from(PRODUCT_IMAGE_BUCKET)
      .remove(imagePaths);

    if (error) {
      this.logger.error(`Failed to remove product images: ${error.message}`);
      throw new InternalServerErrorException(
        'Failed to remove product images',
      );
    }
  }

  private getClient() {
    if (!this.client) {
      this.client = createClient(
        this.configService.getOrThrow<string>('SUPABASE_URL'),
        this.configService.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY'),
        {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        },
      );
    }

    return this.client;
  }

  private getStoragePath(imageUrl: string) {
    const supabaseOrigin = new URL(
      this.configService.getOrThrow<string>('SUPABASE_URL'),
    ).origin;
    const parsedUrl = new URL(imageUrl);
    const bucketPrefix = `/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/`;

    if (
      parsedUrl.origin !== supabaseOrigin ||
      !parsedUrl.pathname.startsWith(bucketPrefix)
    ) {
      throw new InternalServerErrorException(
        'Invalid product image storage URL',
      );
    }

    return decodeURIComponent(parsedUrl.pathname.slice(bucketPrefix.length));
  }
}
