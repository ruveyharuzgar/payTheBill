/**
 * Payment Service
 * Main service for payment operations
 */

import { Injectable } from '@nestjs/common';
import { PaymentType } from '@prisma/client';
import { MonetaryUtil } from '../../../common/utils/monetary.util';
import { AppLoggerService } from '../../../logger/logger.service';
import { PaymentOrchestratorService, ProcessPaymentResult } from './payment-orchestrator.service';
import { IdempotencyService } from './idempotency.service';
import { PaymentRepository } from '../repositories/payment.repository';
import { FullPaymentStrategy } from '../domain/payment-types/full-payment.strategy';
import { RemainingBalanceStrategy } from '../domain/payment-types/remaining-balance.strategy';
import { IPaymentStrategy } from '../interfaces/payment-strategy.interface';

@Injectable()
export class PaymentService {
  private readonly logger = new AppLoggerService();

  constructor(
    private readonly orchestrator: PaymentOrchestratorService,
    private readonly idempotencyService: IdempotencyService,
    private readonly paymentRepository: PaymentRepository,
    private readonly fullPaymentStrategy: FullPaymentStrategy,
    private readonly remainingBalanceStrategy: RemainingBalanceStrategy,
  ) {
    this.logger.setContext('PaymentService');
  }

  /**
   * Initiate payment with idempotency support
   */
  async initiatePayment(
    billId: string,
    sessionId: string,
    sessionBillId: string,
    type: PaymentType,
    amount: string,
    cardToken: string,
    idempotencyKey: string,
  ): Promise<ProcessPaymentResult> {
    // Check idempotency
    const cached = await this.idempotencyService.checkIdempotency(idempotencyKey, sessionId);
    if (cached) {
      this.logger.log('Returning cached payment response', {
        idempotencyKey: idempotencyKey.substring(0, 10),
      });
      return cached as ProcessPaymentResult;
    }

    // Get strategy
    const strategy = this.getStrategy(type);

    // Process payment
    const result = await this.orchestrator.processPayment(
      {
        billId,
        sessionId,
        sessionBillId,
        type,
        amount: MonetaryUtil.toDecimal(amount),
        cardToken,
        currency: 'TRY',
      },
      strategy,
    );

    // Store idempotency record
    await this.idempotencyService.storeIdempotency(
      idempotencyKey,
      sessionId,
      { billId, type, amount, cardToken: '****' },
      result,
    );

    return result;
  }

  /**
   * Get payment status
   */
  async getPaymentStatus(paymentId: string): Promise<{
    paymentId: string;
    status: string;
    amount: string;
    currency: string;
    createdAt: string;
    completedAt?: string;
  }> {
    const payment = await this.paymentRepository.findById(paymentId);

    if (!payment) {
      throw new Error('Payment not found');
    }

    return {
      paymentId: payment.id,
      status: payment.status,
      amount: payment.amount.toString(),
      currency: payment.currency,
      createdAt: payment.createdAt.toISOString(),
      completedAt: payment.completedAt?.toISOString(),
    };
  }

  /**
   * Get payment strategy based on type
   */
  private getStrategy(type: PaymentType): IPaymentStrategy {
    switch (type) {
      case 'FULL':
        return this.fullPaymentStrategy;
      case 'REMAINING':
        return this.remainingBalanceStrategy;
      default:
        throw new Error(`Unsupported payment type: ${type}`);
    }
  }
}
