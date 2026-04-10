/**
 * Prisma service with connection management
 * Handles database lifecycle and error handling
 */

import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { AppLoggerService } from '../logger/logger.service';
import { DatabaseException } from '../common/exceptions/base.exception';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new AppLoggerService();

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'warn' },
      ],
      errorFormat: 'pretty',
    });

    this.logger.setContext('PrismaService');

    // Log slow queries
    this.$on('query' as never, (e: { query: string; duration: number }) => {
      if (e.duration > 1000) {
        this.logger.warn('Slow query detected', {
          query: e.query,
          duration: e.duration,
        });
      }
    });

    // Log errors
    this.$on('error' as never, (e: { message: string }) => {
      this.logger.error('Database error', e.message);
    });

    // Log warnings
    this.$on('warn' as never, (e: { message: string }) => {
      this.logger.warn('Database warning', { message: e.message });
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      this.logger.log('Database connected successfully');
    } catch (error) {
      this.logger.error('Failed to connect to database', (error as Error).message);
      throw new DatabaseException('Database connection failed', error);
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.$disconnect();
      this.logger.log('Database disconnected successfully');
    } catch (error) {
      this.logger.error('Error disconnecting from database', (error as Error).message);
    }
  }

  /**
   * Execute query with error handling
   */
  async executeWithErrorHandling<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      this.logger.error('Database operation failed', (error as Error).message, {
        error,
      });
      throw new DatabaseException('Database operation failed', error);
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
