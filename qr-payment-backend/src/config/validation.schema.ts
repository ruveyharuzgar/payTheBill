/**
 * Configuration validation schema using Joi
 * Validates environment variables at startup
 */

import * as Joi from 'joi';

export const validationSchema = Joi.object({
  // Application
  NODE_ENV: Joi.string().valid('development', 'staging', 'production').default('development'),
  PORT: Joi.number().default(3000),
  API_PREFIX: Joi.string().default('api/v1'),

  // Database
  DATABASE_URL: Joi.string().required(),
  DATABASE_POOL_MIN: Joi.number().default(2),
  DATABASE_POOL_MAX: Joi.number().default(10),
  DATABASE_QUERY_TIMEOUT: Joi.number().default(30000),

  // Redis
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_DB: Joi.number().default(0),
  REDIS_KEY_PREFIX: Joi.string().default('qr-payment:'),

  // Security
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRATION: Joi.string().default('24h'),
  QR_TOKEN_SECRET: Joi.string().required(),
  QR_TOKEN_EXPIRATION: Joi.number().default(1800),
  SESSION_SECRET: Joi.string().required(),
  SESSION_EXPIRATION: Joi.number().default(3600),

  // Rate Limiting
  RATE_LIMIT_TTL: Joi.number().default(900000),
  RATE_LIMIT_MAX: Joi.number().default(100),
  PAYMENT_RATE_LIMIT_TTL: Joi.number().default(900000),
  PAYMENT_RATE_LIMIT_MAX: Joi.number().default(5),

  // Payment Provider
  PAYMENT_PROVIDER: Joi.string().default('mock'),
  PAYMENT_PROVIDER_API_KEY: Joi.string().allow('').optional(),
  PAYMENT_PROVIDER_SECRET_KEY: Joi.string().allow('').optional(),
  PAYMENT_PROVIDER_WEBHOOK_SECRET: Joi.string().allow('').optional(),
  PAYMENT_PROVIDER_BASE_URL: Joi.string().allow('').optional(),

  // Logging
  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'debug').default('info'),
  LOG_FORMAT: Joi.string().valid('json', 'simple').default('json'),

  // Monitoring
  ENABLE_METRICS: Joi.boolean().default(true),
  ENABLE_HEALTH_CHECK: Joi.boolean().default(true),

  // Business Rules
  MIN_PAYMENT_AMOUNT: Joi.string().default('1.00'),
  MAX_PAYMENT_AMOUNT: Joi.string().default('100000.00'),
  PAYMENT_TIMEOUT: Joi.number().default(300000),
  LOCK_TIMEOUT: Joi.number().default(30000),
  IDEMPOTENCY_TTL: Joi.number().default(86400000),

  // Currency
  DEFAULT_CURRENCY: Joi.string().default('TRY'),
  DECIMAL_PLACES: Joi.number().default(2),
});
