/**
 * Session Service
 * Manages customer sessions for bill access
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { AppConfigService } from '../../config/config.service';
import { AppLoggerService } from '../../logger/logger.service';
import { CryptoUtil } from '../../common/utils/crypto.util';
import { InvalidSessionException, ExpiredSessionException } from '../../common/exceptions/base.exception';
import { REDIS_KEYS } from '../../common/constants';

export interface SessionData {
  id: string;
  billId: string;
  token: string;
  expiresAt: Date;
}

@Injectable()
export class SessionService {
  private readonly logger = new AppLoggerService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly configService: AppConfigService,
  ) {
    this.logger.setContext('SessionService');
  }

  /**
   * Create a new customer session
   */
  async createSession(
    billId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<SessionData> {
    const token = CryptoUtil.generateToken(32);
    const expirationSeconds = this.configService.sessionExpiration;
    const expiresAt = new Date(Date.now() + expirationSeconds * 1000);

    // Create session in database
    const session = await this.prisma.customerSession.create({
      data: {
        billId,
        token,
        expiresAt,
        ipAddress,
        userAgent,
      },
    });

    // Cache session in Redis for fast lookup
    await this.cacheSession(session.id, session.billId, expirationSeconds);

    this.logger.log('Session created', {
      sessionId: session.id,
      billId,
      expiresAt,
    });

    return {
      id: session.id,
      billId: session.billId,
      token: session.token,
      expiresAt: session.expiresAt,
    };
  }

  /**
   * Validate session token and return session data
   */
  async validateSession(token: string): Promise<SessionData> {
    // Try to get from cache first
    const cachedSession = await this.getSessionFromCache(token);
    if (cachedSession) {
      return cachedSession;
    }

    // Get from database
    const session = await this.prisma.customerSession.findUnique({
      where: { token },
    });

    if (!session) {
      this.logger.warn('Session not found', { token: token.substring(0, 10) });
      throw new InvalidSessionException();
    }

    // Check expiration
    if (session.expiresAt < new Date()) {
      this.logger.warn('Session expired', {
        sessionId: session.id,
        expiresAt: session.expiresAt,
      });
      throw new ExpiredSessionException();
    }

    // Update last accessed time
    await this.prisma.customerSession.update({
      where: { id: session.id },
      data: { lastAccessedAt: new Date() },
    });

    // Cache for next time
    const remainingSeconds = Math.floor(
      (session.expiresAt.getTime() - Date.now()) / 1000,
    );
    await this.cacheSession(session.id, session.billId, remainingSeconds);

    this.logger.debug('Session validated', { sessionId: session.id });

    return {
      id: session.id,
      billId: session.billId,
      token: session.token,
      expiresAt: session.expiresAt,
    };
  }

  /**
   * Invalidate a session
   */
  async invalidateSession(sessionId: string): Promise<void> {
    const session = await this.prisma.customerSession.findUnique({
      where: { id: sessionId },
    });

    if (session) {
      // Remove from cache
      await this.redis.del(`${REDIS_KEYS.SESSION_PREFIX}${session.token}`);
      
      // Could soft delete from DB, but for now just let it expire
      this.logger.log('Session invalidated', { sessionId });
    }
  }

  /**
   * Cache session in Redis
   */
  private async cacheSession(
    sessionId: string,
    billId: string,
    ttlSeconds: number,
  ): Promise<void> {
    const key = `${REDIS_KEYS.SESSION_PREFIX}${sessionId}`;
    const value = JSON.stringify({ sessionId, billId });
    await this.redis.set(key, value, ttlSeconds);
  }

  /**
   * Get session from Redis cache
   */
  private async getSessionFromCache(token: string): Promise<SessionData | null> {
    const key = `${REDIS_KEYS.SESSION_PREFIX}${token}`;
    const cached = await this.redis.get(key);

    if (!cached) {
      return null;
    }

    try {
      const { sessionId, billId } = JSON.parse(cached);
      
      // Get full session from DB to get expiration
      const session = await this.prisma.customerSession.findUnique({
        where: { id: sessionId },
      });

      if (!session) {
        return null;
      }

      return {
        id: session.id,
        billId: session.billId,
        token: session.token,
        expiresAt: session.expiresAt,
      };
    } catch {
      return null;
    }
  }
}
