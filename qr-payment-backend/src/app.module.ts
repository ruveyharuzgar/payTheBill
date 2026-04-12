/**
 * Root application module
 * Imports all feature modules and configures global settings
 */

import { Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { ValidationPipe } from '@nestjs/common';

// Core modules
import { AppConfigModule } from './config/config.module';
import { LoggerModule } from './logger/logger.module';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { HealthModule } from './health/health.module';

// Feature modules
import { QrModule } from './modules/qr/qr.module';
import { SessionModule } from './modules/session/session.module';
import { BillModule } from './modules/bill/bill.module';
import { PaymentModule } from './modules/payment/payment.module';
import { ProviderModule } from './modules/provider/provider.module';
import { AdminModule } from './modules/admin/admin.module';

// Filters
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

// Config
import { AppConfigService } from './config/config.service';

@Module({
  imports: [
    // Core infrastructure
    AppConfigModule,
    LoggerModule,
    DatabaseModule,
    RedisModule,

    // Rate limiting
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        throttlers: [{
          ttl: config.rateLimitTtl,
          limit: config.rateLimitMax,
        }],
      }),
    }),

    // Feature modules
    HealthModule,
    QrModule,
    SessionModule,
    BillModule,
    ProviderModule,
    PaymentModule,
    AdminModule,
    
    // TODO: Add in next phases
    // WebhookModule,
  ],
  providers: [
    // Global exception filter
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    // Global validation pipe
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    },
  ],
})
export class AppModule {}
