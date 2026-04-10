/**
 * Type-safe configuration service
 * Provides access to validated environment variables
 */

import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: NestConfigService) {}

  // Application
  get nodeEnv(): string {
    return this.configService.get<string>('NODE_ENV', 'development');
  }

  get port(): number {
    return this.configService.get<number>('PORT', 3000);
  }

  get apiPrefix(): string {
    return this.configService.get<string>('API_PREFIX', 'api/v1');
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  get isDevelopment(): boolean {
    return this.nodeEnv === 'development';
  }

  // Database
  get databaseUrl(): string {
    return this.configService.get<string>('DATABASE_URL')!;
  }

  get databasePoolMin(): number {
    return this.configService.get<number>('DATABASE_POOL_MIN', 2);
  }

  get databasePoolMax(): number {
    return this.configService.get<number>('DATABASE_POOL_MAX', 10);
  }

  get databaseQueryTimeout(): number {
    return this.configService.get<number>('DATABASE_QUERY_TIMEOUT', 30000);
  }

  // Redis
  get redisHost(): string {
    return this.configService.get<string>('REDIS_HOST', 'localhost');
  }

  get redisPort(): number {
    return this.configService.get<number>('REDIS_PORT', 6379);
  }

  get redisPassword(): string | undefined {
    const password = this.configService.get<string>('REDIS_PASSWORD');
    return password || undefined;
  }

  get redisDb(): number {
    return this.configService.get<number>('REDIS_DB', 0);
  }

  get redisKeyPrefix(): string {
    return this.configService.get<string>('REDIS_KEY_PREFIX', 'qr-payment:');
  }

  // Security
  get jwtSecret(): string {
    return this.configService.get<string>('JWT_SECRET')!;
  }

  get jwtExpiration(): string {
    return this.configService.get<string>('JWT_EXPIRATION', '24h');
  }

  get qrTokenSecret(): string {
    return this.configService.get<string>('QR_TOKEN_SECRET')!;
  }

  get qrTokenExpiration(): number {
    return this.configService.get<number>('QR_TOKEN_EXPIRATION', 1800);
  }

  get sessionSecret(): string {
    return this.configService.get<string>('SESSION_SECRET')!;
  }

  get sessionExpiration(): number {
    return this.configService.get<number>('SESSION_EXPIRATION', 3600);
  }

  // Rate Limiting
  get rateLimitTtl(): number {
    return this.configService.get<number>('RATE_LIMIT_TTL', 900000);
  }

  get rateLimitMax(): number {
    return this.configService.get<number>('RATE_LIMIT_MAX', 100);
  }

  get paymentRateLimitTtl(): number {
    return this.configService.get<number>('PAYMENT_RATE_LIMIT_TTL', 900000);
  }

  get paymentRateLimitMax(): number {
    return this.configService.get<number>('PAYMENT_RATE_LIMIT_MAX', 5);
  }

  // Payment Provider
  get paymentProvider(): string {
    return this.configService.get<string>('PAYMENT_PROVIDER', 'mock');
  }

  get paymentProviderApiKey(): string | undefined {
    return this.configService.get<string>('PAYMENT_PROVIDER_API_KEY');
  }

  get paymentProviderSecretKey(): string | undefined {
    return this.configService.get<string>('PAYMENT_PROVIDER_SECRET_KEY');
  }

  get paymentProviderWebhookSecret(): string | undefined {
    return this.configService.get<string>('PAYMENT_PROVIDER_WEBHOOK_SECRET');
  }

  get paymentProviderBaseUrl(): string | undefined {
    return this.configService.get<string>('PAYMENT_PROVIDER_BASE_URL');
  }

  // Logging
  get logLevel(): string {
    return this.configService.get<string>('LOG_LEVEL', 'info');
  }

  get logFormat(): string {
    return this.configService.get<string>('LOG_FORMAT', 'json');
  }

  // Monitoring
  get enableMetrics(): boolean {
    return this.configService.get<boolean>('ENABLE_METRICS', true);
  }

  get enableHealthCheck(): boolean {
    return this.configService.get<boolean>('ENABLE_HEALTH_CHECK', true);
  }

  // Business Rules
  get minPaymentAmount(): string {
    return this.configService.get<string>('MIN_PAYMENT_AMOUNT', '1.00');
  }

  get maxPaymentAmount(): string {
    return this.configService.get<string>('MAX_PAYMENT_AMOUNT', '100000.00');
  }

  get paymentTimeout(): number {
    return this.configService.get<number>('PAYMENT_TIMEOUT', 300000);
  }

  get lockTimeout(): number {
    return this.configService.get<number>('LOCK_TIMEOUT', 30000);
  }

  get idempotencyTtl(): number {
    return this.configService.get<number>('IDEMPOTENCY_TTL', 86400000);
  }

  // Currency
  get defaultCurrency(): string {
    return this.configService.get<string>('DEFAULT_CURRENCY', 'TRY');
  }

  get decimalPlaces(): number {
    return this.configService.get<number>('DECIMAL_PLACES', 2);
  }
}
