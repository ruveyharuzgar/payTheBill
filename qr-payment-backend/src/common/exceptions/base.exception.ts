/**
 * Base exception classes
 * All custom exceptions should extend these
 */

import { HttpException, HttpStatus } from '@nestjs/common';

export interface ErrorResponse {
  statusCode: number;
  errorCode: string;
  message: string;
  timestamp: string;
  path?: string;
  details?: unknown;
}

export class BaseException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    statusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
    public readonly details?: unknown,
  ) {
    super(
      {
        errorCode,
        message,
        details,
      },
      statusCode,
    );
  }
}

// ============================================================================
// VALIDATION EXCEPTIONS (400)
// ============================================================================

export class ValidationException extends BaseException {
  constructor(message: string, details?: unknown) {
    super('INVALID_INPUT', message, HttpStatus.BAD_REQUEST, details);
  }
}

export class InvalidQRTokenException extends BaseException {
  constructor(message: string = 'Invalid QR token') {
    super('INVALID_QR_TOKEN', message, HttpStatus.BAD_REQUEST);
  }
}

export class ExpiredQRTokenException extends BaseException {
  constructor(message: string = 'QR token has expired') {
    super('EXPIRED_QR_TOKEN', message, HttpStatus.BAD_REQUEST);
  }
}

export class InvalidSessionException extends BaseException {
  constructor(message: string = 'Invalid session') {
    super('INVALID_SESSION', message, HttpStatus.UNAUTHORIZED);
  }
}

export class ExpiredSessionException extends BaseException {
  constructor(message: string = 'Session has expired') {
    super('EXPIRED_SESSION', message, HttpStatus.UNAUTHORIZED);
  }
}

// ============================================================================
// BUSINESS LOGIC EXCEPTIONS (400, 404)
// ============================================================================

export class BillNotFoundException extends BaseException {
  constructor(billId: string) {
    super('BILL_NOT_FOUND', `Bill not found: ${billId}`, HttpStatus.NOT_FOUND);
  }
}

export class BillAlreadyPaidException extends BaseException {
  constructor(billId: string) {
    super('BILL_ALREADY_PAID', `Bill already paid: ${billId}`, HttpStatus.BAD_REQUEST);
  }
}

export class BillLockedException extends BaseException {
  constructor(billId: string) {
    super('BILL_LOCKED', `Bill is locked: ${billId}`, HttpStatus.CONFLICT);
  }
}

export class InsufficientBalanceException extends BaseException {
  constructor(billId: string, requested: string, available: string) {
    super(
      'INSUFFICIENT_BALANCE',
      `Insufficient balance. Requested: ${requested}, Available: ${available}`,
      HttpStatus.BAD_REQUEST,
      { billId, requested, available },
    );
  }
}

export class OverpaymentAttemptException extends BaseException {
  constructor(billId: string, requested: string, remaining: string) {
    super(
      'OVERPAYMENT_ATTEMPT',
      `Overpayment attempt detected. Requested: ${requested}, Remaining: ${remaining}`,
      HttpStatus.BAD_REQUEST,
      { billId, requested, remaining },
    );
  }
}

export class ItemsNotAvailableException extends BaseException {
  constructor(message: string, details?: unknown) {
    super('ITEMS_NOT_AVAILABLE', message, HttpStatus.BAD_REQUEST, details);
  }
}

// ============================================================================
// CONCURRENCY EXCEPTIONS (409)
// ============================================================================

export class ConcurrentPaymentConflictException extends BaseException {
  constructor(billId: string) {
    super(
      'CONCURRENT_PAYMENT_CONFLICT',
      'Another payment is being processed for this bill. Please try again.',
      HttpStatus.CONFLICT,
      { billId },
    );
  }
}

export class LockAcquisitionFailedException extends BaseException {
  constructor(resource: string) {
    super(
      'LOCK_ACQUISITION_FAILED',
      `Failed to acquire lock for: ${resource}`,
      HttpStatus.CONFLICT,
    );
  }
}

export class OptimisticLockFailedException extends BaseException {
  constructor(entity: string, id: string) {
    super(
      'OPTIMISTIC_LOCK_FAILED',
      `Optimistic lock failed for ${entity}: ${id}`,
      HttpStatus.CONFLICT,
    );
  }
}

// ============================================================================
// PAYMENT PROVIDER EXCEPTIONS
// ============================================================================

export class PaymentDeclinedException extends BaseException {
  constructor(reason?: string) {
    super(
      'PAYMENT_DECLINED',
      reason || 'Payment was declined by the provider',
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}

export class InvalidCardException extends BaseException {
  constructor(message: string = 'Invalid card details') {
    super('INVALID_CARD', message, HttpStatus.BAD_REQUEST);
  }
}

export class InsufficientFundsException extends BaseException {
  constructor() {
    super('INSUFFICIENT_FUNDS', 'Insufficient funds', HttpStatus.PAYMENT_REQUIRED);
  }
}

export class ProviderErrorException extends BaseException {
  constructor(message: string, details?: unknown) {
    super('PROVIDER_ERROR', message, HttpStatus.BAD_GATEWAY, details);
  }
}

export class ProviderTimeoutException extends BaseException {
  constructor() {
    super(
      'PROVIDER_TIMEOUT',
      'Payment provider timeout. Please try again.',
      HttpStatus.GATEWAY_TIMEOUT,
    );
  }
}

// ============================================================================
// SYSTEM EXCEPTIONS (500)
// ============================================================================

export class DatabaseException extends BaseException {
  constructor(message: string, details?: unknown) {
    super('DATABASE_ERROR', message, HttpStatus.INTERNAL_SERVER_ERROR, details);
  }
}

export class RedisException extends BaseException {
  constructor(message: string, details?: unknown) {
    super('REDIS_ERROR', message, HttpStatus.INTERNAL_SERVER_ERROR, details);
  }
}
