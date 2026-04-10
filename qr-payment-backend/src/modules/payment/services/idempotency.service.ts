/**
 * Idempotency Service
 * Prevents duplicate payment processing
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { RedisService } from '../../../redis/redis.service';
import { AppConfigService } from '../../../config/config.service';
import { AppLoggerService } from '../../../logger/logger.service';
import { REDIS_KEYS } from '../../../common/constants';

export interface IdempotencyRecord {
  key: string;
  sessionId: string;
  response: unknown;
}

@Injectable()
export class IdempotencyService {
  private readonly logger = new AppLoggerService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly configService: AppConfigService,
  ) {
    this.logger.setContext('IdempotencyService');
  }

  /**
   * Check if idempotency key exists and return cached response
   */
  async checkIdempotency(
    key: string,
    sessionId: string,
  ): Promise<unknown | null> {
    // Try Redis cache first (fast path)
    const cached = await this.getFromCache(key, sessionId);
    if (cached) {
      this.logger.log('Idempotency key found in cache', { key: key.substring(0, 10) });
      return cached;
    }

    // Check database
    const record = await this.prisma.idempotencyRecord.findUnique({
      where: {
        key_sessionId: {
          key,
          sessionId,
        },
      },
    });

    if (record) {
      this.logger.log('Idempotency key found in database', { key: key.substring(0, 10) });
      
      // Cache for next time
      await this.cacheResponse(key, sessionId, record.responsePayload);
      
      return record.responsePayload;
    }

    return null;
  }

  /**
   * Store idempotency record
   */
  async storeIdempotency(
    key: string,
    sessionId: string,
    requestPayload: unknown,
    responsePayload: unknown,
  ): Promise<void> {
    const ttlMs = this.configService.idempotencyTtl;
    const expiresAt = new Date(Date.now() + ttlMs);

    // Store in database
    await this.prisma.idempotencyRecord.create({
      data: {
        key,
        sessionId,
        requestPayload: requestPayload as object,
        responsePayload: responsePayload as object,
        expiresAt,
      },
    });

    // Cache in Redis
    await this.cacheResponse(key, sessionId, responsePayload);

    this.logger.log('Idempotency record stored', {
      key: key.substring(0, 10),
      expiresAt,
    });
  }

  /**
   * Cache response in Redis
   */
  private async cacheResponse(
    key: string,
    sessionId: string,
    response: unknown,
  ): Promise<void> {
    const cacheKey = `${REDIS_KEYS.IDEMPOTENCY_PREFIX}${key}:${sessionId}`;
    const ttlSeconds = Math.floor(this.configService.idempotencyTtl / 1000);
    
    await this.redis.set(cacheKey, JSON.stringify(response), ttlSeconds);
  }

  /**
   * Get response from Redis cache
   */
  private async getFromCache(
    key: string,
    sessionId: string,
  ): Promise<unknown | null> {
    const cacheKey = `${REDIS_KEYS.IDEMPOTENCY_PREFIX}${key}:${sessionId}`;
    const cached = await this.redis.get(cacheKey);

    if (!cached) {
      return null;
    }

    try {
      return JSON.parse(cached);
    } catch {
      return null;
    }
  }

  /**
   * Clean up expired idempotency records (scheduled job)
   */
  async cleanupExpired(): Promise<number> {
    const result = await this.prisma.idempotencyRecord.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });

    this.logger.log('Expired idempotency records cleaned up', { count: result.count });
    
    return result.count;
  }
}
