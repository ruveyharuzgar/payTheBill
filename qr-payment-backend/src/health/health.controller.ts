/**
 * Health check controller
 * Provides endpoints for monitoring system health
 */

import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  HealthCheckResult,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly memory: MemoryHealthIndicator,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Check application health' })
  @ApiResponse({ status: 200, description: 'Application is healthy' })
  @ApiResponse({ status: 503, description: 'Application is unhealthy' })
  async check(): Promise<HealthCheckResult> {
    return this.health.check([
      // Database health
      async () => {
        const isHealthy = await this.prisma.healthCheck();
        return {
          database: {
            status: isHealthy ? 'up' : 'down',
          },
        };
      },
      // Redis health
      async () => {
        const isHealthy = await this.redis.healthCheck();
        return {
          redis: {
            status: isHealthy ? 'up' : 'down',
          },
        };
      },
      // Memory health (heap should not exceed 150MB)
      async () => this.memory.checkHeap('memory_heap', 150 * 1024 * 1024),
    ]);
  }

  @Get('ready')
  @ApiOperation({ summary: 'Check if application is ready to serve traffic' })
  @ApiResponse({ status: 200, description: 'Application is ready' })
  async ready(): Promise<{ status: string }> {
    const dbHealthy = await this.prisma.healthCheck();
    const redisHealthy = await this.redis.healthCheck();

    if (dbHealthy && redisHealthy) {
      return { status: 'ready' };
    }

    return { status: 'not ready' };
  }

  @Get('live')
  @ApiOperation({ summary: 'Check if application is alive' })
  @ApiResponse({ status: 200, description: 'Application is alive' })
  async live(): Promise<{ status: string }> {
    return { status: 'alive' };
  }
}
