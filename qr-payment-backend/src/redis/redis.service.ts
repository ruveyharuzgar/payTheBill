/**
 * Redis service with distributed locking support
 * Critical for concurrency control in payment operations
 */

import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { AppConfigService } from '../config/config.service';
import { AppLoggerService } from '../logger/logger.service';
import { RedisException, LockAcquisitionFailedException } from '../common/exceptions/base.exception';
import { REDIS_KEYS } from '../common/constants';

export interface RedisLock {
  key: string;
  value: string;
  release: () => Promise<void>;
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis;
  private readonly logger = new AppLoggerService();

  constructor(private readonly configService: AppConfigService) {
    this.logger.setContext('RedisService');
  }

  async onModuleInit(): Promise<void> {
    try {
      this.client = new Redis({
        host: this.configService.redisHost,
        port: this.configService.redisPort,
        password: this.configService.redisPassword,
        db: this.configService.redisDb,
        keyPrefix: this.configService.redisKeyPrefix,
        retryStrategy: (times) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
      });

      this.client.on('connect', () => {
        this.logger.log('Redis connected successfully');
      });

      this.client.on('error', (error) => {
        this.logger.error('Redis error', error.message);
      });

      await this.client.ping();
    } catch (error) {
      this.logger.error('Failed to connect to Redis', (error as Error).message);
      throw new RedisException('Redis connection failed', error);
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.client.quit();
      this.logger.log('Redis disconnected successfully');
    } catch (error) {
      this.logger.error('Error disconnecting from Redis', (error as Error).message);
    }
  }

  /**
   * Acquire distributed lock
   * Uses SET NX EX for atomic lock acquisition
   */
  async acquireLock(resource: string, ttlMs: number = 30000): Promise<RedisLock> {
    const key = `${REDIS_KEYS.LOCK_PREFIX}${resource}`;
    const value = `${Date.now()}-${Math.random()}`;
    const ttlSeconds = Math.ceil(ttlMs / 1000);

    try {
      const result = await this.client.set(key, value, 'EX', ttlSeconds, 'NX');

      if (result !== 'OK') {
        this.logger.warn('Failed to acquire lock', { resource, key });
        throw new LockAcquisitionFailedException(resource);
      }

      this.logger.debug('Lock acquired', { resource, key, ttl: ttlMs });

      return {
        key,
        value,
        release: async () => {
          await this.releaseLock(key, value);
        },
      };
    } catch (error) {
      if (error instanceof LockAcquisitionFailedException) {
        throw error;
      }
      this.logger.error('Error acquiring lock', (error as Error).message, { resource });
      throw new RedisException('Lock acquisition failed', error);
    }
  }

  /**
   * Release lock with Lua script for atomicity
   * Only releases if the value matches (prevents releasing someone else's lock)
   */
  private async releaseLock(key: string, value: string): Promise<void> {
    const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;

    try {
      const result = await this.client.eval(luaScript, 1, key, value);
      
      if (result === 1) {
        this.logger.debug('Lock released', { key });
      } else {
        this.logger.warn('Lock already expired or released', { key });
      }
    } catch (error) {
      this.logger.error('Error releasing lock', (error as Error).message, { key });
    }
  }

  /**
   * Get value from Redis
   */
  async get(key: string): Promise<string | null> {
    try {
      return await this.client.get(key);
    } catch (error) {
      this.logger.error('Error getting value from Redis', (error as Error).message, { key });
      throw new RedisException('Redis get failed', error);
    }
  }

  /**
   * Set value in Redis
   */
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    try {
      if (ttlSeconds) {
        await this.client.setex(key, ttlSeconds, value);
      } else {
        await this.client.set(key, value);
      }
    } catch (error) {
      this.logger.error('Error setting value in Redis', (error as Error).message, { key });
      throw new RedisException('Redis set failed', error);
    }
  }

  /**
   * Delete key from Redis
   */
  async del(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (error) {
      this.logger.error('Error deleting key from Redis', (error as Error).message, { key });
      throw new RedisException('Redis delete failed', error);
    }
  }

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      this.logger.error('Error checking key existence in Redis', (error as Error).message, { key });
      throw new RedisException('Redis exists check failed', error);
    }
  }

  /**
   * Increment value
   */
  async incr(key: string): Promise<number> {
    try {
      return await this.client.incr(key);
    } catch (error) {
      this.logger.error('Error incrementing value in Redis', (error as Error).message, { key });
      throw new RedisException('Redis increment failed', error);
    }
  }

  /**
   * Set expiration on key
   */
  async expire(key: string, ttlSeconds: number): Promise<void> {
    try {
      await this.client.expire(key, ttlSeconds);
    } catch (error) {
      this.logger.error('Error setting expiration in Redis', (error as Error).message, { key });
      throw new RedisException('Redis expire failed', error);
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }

  /**
   * Get Redis client for advanced operations
   */
  getClient(): Redis {
    return this.client;
  }
}
