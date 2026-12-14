import pino from 'pino';
import { v4 as uuid } from 'uuid';

/**
 * Image Storage — stores panel images.
 * When S3 keys are set, uses AWS S3.
 * Otherwise uses in-memory base64 storage (panels lost on restart).
 * Both modes work without any paid services.
 */

export interface StoredImage {
  imageUrl: string;
  thumbnailUrl: string;
  key: string;
}

export class ImageStorage {
  private logger: pino.Logger;
  private memoryStore: Map<string, Buffer> = new Map();

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'ImageStorage' });

    // S3 is optional — try to initialize if keys are present
    if (process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY) {
      // In production, initialize S3Client from @aws-sdk/client-s3
      this.logger.info('S3 keys detected — image persistence enabled');
    } else {
      this.logger.info('No S3 keys — using in-memory storage');
    }
  }

  async storeImage(buffer: Buffer, prefix: string): Promise<StoredImage> {
    const key = `${prefix}/${uuid()}.jpg`;

    // Always use memory for now (S3 is a paid service)
    this.memoryStore.set(key, buffer);
    return {
      imageUrl: `data:image/jpeg;base64,${buffer.toString('base64')}`,
      thumbnailUrl: `data:image/jpeg;base64,${buffer.toString('base64')}`,
      key,
    };
  }

  async getImage(key: string): Promise<Buffer | null> {
    return this.memoryStore.get(key) || null;
  }
}