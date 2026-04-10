/**
 * Structured JSON logger service
 * Masks sensitive data automatically
 */

import { Injectable, LoggerService as NestLoggerService, Scope } from '@nestjs/common';
import * as winston from 'winston';
import { SENSITIVE_FIELDS } from '../common/constants';

@Injectable({ scope: Scope.TRANSIENT })
export class AppLoggerService implements NestLoggerService {
  private logger: winston.Logger;
  private context?: string;

  constructor() {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      transports: [
        new winston.transports.Console({
          format:
            process.env.LOG_FORMAT === 'simple'
              ? winston.format.combine(winston.format.colorize(), winston.format.simple())
              : winston.format.json(),
        }),
      ],
    });
  }

  setContext(context: string): void {
    this.context = context;
  }

  log(message: string, context?: string | object): void {
    const meta = this.buildMeta(context);
    this.logger.info(message, meta);
  }

  error(message: string, trace?: string, context?: string | object): void {
    const meta = this.buildMeta(context);
    this.logger.error(message, { ...meta, trace });
  }

  warn(message: string, context?: string | object): void {
    const meta = this.buildMeta(context);
    this.logger.warn(message, meta);
  }

  debug(message: string, context?: string | object): void {
    const meta = this.buildMeta(context);
    this.logger.debug(message, meta);
  }

  verbose(message: string, context?: string | object): void {
    const meta = this.buildMeta(context);
    this.logger.verbose(message, meta);
  }

  /**
   * Build metadata object with context and masking
   */
  private buildMeta(context?: string | object): object {
    const meta: Record<string, unknown> = {
      context: typeof context === 'string' ? context : this.context,
    };

    if (typeof context === 'object') {
      Object.assign(meta, this.maskSensitiveData(context));
    }

    return meta;
  }

  /**
   * Recursively mask sensitive data in objects
   */
  private maskSensitiveData(obj: unknown): unknown {
    if (obj === null || obj === undefined) {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.maskSensitiveData(item));
    }

    if (typeof obj === 'object') {
      const masked: Record<string, unknown> = {};
      
      for (const [key, value] of Object.entries(obj)) {
        if (this.isSensitiveField(key)) {
          masked[key] = this.maskValue(value);
        } else if (typeof value === 'object') {
          masked[key] = this.maskSensitiveData(value);
        } else {
          masked[key] = value;
        }
      }
      
      return masked;
    }

    return obj;
  }

  /**
   * Check if field name is sensitive
   */
  private isSensitiveField(fieldName: string): boolean {
    const lowerField = fieldName.toLowerCase();
    return SENSITIVE_FIELDS.some((sensitive) => lowerField.includes(sensitive.toLowerCase()));
  }

  /**
   * Mask sensitive value
   */
  private maskValue(value: unknown): string {
    if (typeof value === 'string') {
      if (value.length <= 4) {
        return '****';
      }
      // Show last 4 characters for card numbers
      return `****${value.slice(-4)}`;
    }
    return '****';
  }
}
