/**
 * Payment Orchestrator Service
 * Coordinates the entire payment flow with locking and transactions
 * CRITICAL: This is the heart of the payment system
 */

import { Injectable, Inject } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { PaymentType } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { RedisService } from '../../../redis/redis.service';
import { AppLoggerService } from '../../../logger/logger.service';
import { MonetaryUtil } from '../../../common/utils/monetary.util';
import { PaymentRepository } from '../repositories/payment.repository';
import { PaymentAllocationRepository } from '../repositories/payment-allocation.repository';
import { PaymentValidatorService } from './payment-validator.service';
import { IPaymentProvider } from '../../provider/interfaces/payment-provider.interface';
import { IPaymentStrategy } from '../interfaces/payment-strategy.interface';
import { PaymentStateMachine } from '../domain/payment-state-machine';
import {
  ConcurrentPaymentConflictException,
  ProviderErrorException,
  ProviderTimeoutException,
} from '../../../common/exceptions/base.exception';

export interface ProcessPaymentRequest {
  billId: string;
  sessionId: string;
  sessionBillId: string;
  type: PaymentType;
  amount: Decimal;
  cardToken: string;
  currency: string;
}

export interface ProcessPaymentResult {
  paymentId: string;
  status: string;
  amount: string;
  currency: string;
  message: string;
  transactionId?: string;
  redirectUrl?: string;
  createdAt: string;
}

@Injectable()
export class PaymentOrchestratorService {
  private readonly logger = new AppLoggerService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly paymentRepository: PaymentRepository,
    private readonly allocationRepository: PaymentAllocationRepository,
    private readonly validator: PaymentValidatorService,
    @Inject('IPaymentProvider') private readonly paymentProvider: IPaymentProvider,
  ) {
    this.logger.setContext('PaymentOrchestratorService');
  }

  /**
   * Process payment with full orchestration
   * Handles locking, validation, provider call, and state updates
   */
  async processPayment(
    request: ProcessPaymentRequest,
    strategy: IPaymentStrategy,
  ): Promise<ProcessPaymentResult> {
    const startTime = Date.now();

    this.logger.log('Payment processing started', {
      billId: request.billId,
      type: request.type,
      amount: MonetaryUtil.toString(request.amount),
    });

    // Step 1: Validate payment request (pre-lock validation)
    await this.validator.validatePaymentRequest(
      request.billId,
      request.sessionBillId,
      request.amount,
    );

    // Step 2: Acquire distributed lock on bill
    const lock = await this.redis.acquireLock(`bill:${request.billId}`, 30000);

    try {
      // Step 3: Revalidate after acquiring lock (prevent race conditions)
      await this.validator.validatePaymentRequest(
        request.billId,
        request.sessionBillId,
        request.amount,
      );

      // Step 4: Validate with strategy
      await strategy.validate(request.billId, request.amount);

      // Step 5: Calculate allocations
      const calculation = await strategy.calculate(request.billId);

      // Step 6: Create payment record
      const payment = await this.paymentRepository.createPayment({
        billId: request.billId,
        sessionId: request.sessionId,
        type: request.type,
        amount: request.amount,
        currency: request.currency,
        providerName: 'mock', // TODO: Get from config
      });

      this.logger.log('Payment record created', { paymentId: payment.id });

      // Step 7: Update status to INITIATED
      await this.paymentRepository.updatePaymentStatus(payment.id, 'INITIATED');

      // Step 8: Call payment provider
      const providerStartTime = Date.now();
      let providerResponse;

      try {
        providerResponse = await this.paymentProvider.processPayment({
          amount: MonetaryUtil.toString(request.amount),
          currency: request.currency,
          cardToken: request.cardToken,
          billId: request.billId,
          paymentId: payment.id,
        });
      } catch (error) {
        const duration = Date.now() - providerStartTime;

        // Log attempt
        await this.paymentRepository.createPaymentAttempt({
          paymentId: payment.id,
          attemptNumber: 1,
          requestPayload: {
            amount: MonetaryUtil.toString(request.amount),
            currency: request.currency,
            cardToken: '****', // Masked
          },
          status: 'FAILED',
          errorMessage: (error as Error).message,
          duration,
        });

        this.logger.error('Provider call failed', (error as Error).message, {
          paymentId: payment.id,
          duration,
        });

        // Update payment status
        await this.paymentRepository.updatePaymentStatus(payment.id, 'FAILED');

        throw new ProviderErrorException('Payment provider error', error);
      }

      const providerDuration = Date.now() - providerStartTime;

      // Step 9: Log attempt
      await this.paymentRepository.createPaymentAttempt({
        paymentId: payment.id,
        attemptNumber: 1,
        requestPayload: {
          amount: MonetaryUtil.toString(request.amount),
          currency: request.currency,
          cardToken: '****', // Masked
        },
        responsePayload: {
          status: providerResponse.status,
          transactionId: providerResponse.transactionId,
        },
        status: providerResponse.status,
        errorCode: providerResponse.errorCode,
        errorMessage: providerResponse.errorMessage,
        providerRequestId: providerResponse.transactionId,
        duration: providerDuration,
      });

      // Step 10: Handle provider response
      if (providerResponse.status === 'REQUIRES_ACTION') {
        // 3D Secure or similar
        await this.paymentRepository.updatePaymentStatus(
          payment.id,
          'REQUIRES_ACTION',
          providerResponse.transactionId,
          providerResponse.redirectUrl,
        );

        this.logger.log('Payment requires action', {
          paymentId: payment.id,
          redirectUrl: providerResponse.redirectUrl,
        });

        return {
          paymentId: payment.id,
          status: 'REQUIRES_ACTION',
          amount: MonetaryUtil.toString(request.amount),
          currency: request.currency,
          message: '3D Secure authentication required',
          redirectUrl: providerResponse.redirectUrl,
          createdAt: payment.createdAt.toISOString(),
        };
      }

      if (providerResponse.status === 'PENDING') {
        // Async processing
        await this.paymentRepository.updatePaymentStatus(
          payment.id,
          'PENDING',
          providerResponse.transactionId,
        );

        this.logger.log('Payment pending', { paymentId: payment.id });

        return {
          paymentId: payment.id,
          status: 'PENDING',
          amount: MonetaryUtil.toString(request.amount),
          currency: request.currency,
          message: 'Payment is being processed',
          transactionId: providerResponse.transactionId,
          createdAt: payment.createdAt.toISOString(),
        };
      }

      if (!providerResponse.success || providerResponse.status === 'FAILED') {
        // Payment failed
        await this.paymentRepository.updatePaymentStatus(payment.id, 'FAILED');

        this.logger.warn('Payment failed', {
          paymentId: payment.id,
          errorCode: providerResponse.errorCode,
          errorMessage: providerResponse.errorMessage,
        });

        return {
          paymentId: payment.id,
          status: 'FAILED',
          amount: MonetaryUtil.toString(request.amount),
          currency: request.currency,
          message: providerResponse.errorMessage || 'Payment failed',
          createdAt: payment.createdAt.toISOString(),
        };
      }

      // Step 11: Payment successful - update in transaction
      await this.prisma.$transaction(async (tx) => {
        // Update payment status
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: 'SUCCESS',
            providerPaymentId: providerResponse.transactionId,
            completedAt: new Date(),
          },
        });

        // Create allocations and update bill items
        await this.allocationRepository.createAllocations(
          tx,
          payment.id,
          calculation.allocations,
          request.currency,
        );

        // Calculate new remaining balance
        const bill = await tx.bill.findUnique({ where: { id: request.billId } });
        const totalPaid = await this.calculateTotalPaid(tx, request.billId);

        // Verify no overpayment
        if (MonetaryUtil.greaterThan(totalPaid, bill!.grandTotal.toString())) {
          throw new Error('Overpayment detected - rolling back transaction');
        }

        // Update bill status
        const remainingBalance = MonetaryUtil.subtract(
          bill!.grandTotal.toString(),
          totalPaid,
        );

        let newBillStatus = bill!.status;
        if (MonetaryUtil.isZero(remainingBalance)) {
          newBillStatus = 'PAID';
        } else if (MonetaryUtil.greaterThan(totalPaid, '0')) {
          newBillStatus = 'PARTIALLY_PAID';
        }

        await tx.bill.update({
          where: { id: request.billId },
          data: {
            status: newBillStatus,
            version: { increment: 1 }, // Optimistic locking
          },
        });

        this.logger.log('Payment completed successfully', {
          paymentId: payment.id,
          billStatus: newBillStatus,
          remainingBalance: MonetaryUtil.toString(remainingBalance),
        });
      });

      const totalDuration = Date.now() - startTime;

      this.logger.log('Payment processing completed', {
        paymentId: payment.id,
        duration: totalDuration,
      });

      return {
        paymentId: payment.id,
        status: 'SUCCESS',
        amount: MonetaryUtil.toString(request.amount),
        currency: request.currency,
        message: 'Payment successful',
        transactionId: providerResponse.transactionId,
        createdAt: payment.createdAt.toISOString(),
      };
    } catch (error) {
      this.logger.error('Payment processing failed', (error as Error).message, {
        billId: request.billId,
        error,
      });
      throw error;
    } finally {
      // Step 12: Always release lock
      await lock.release();
      this.logger.debug('Lock released', { billId: request.billId });
    }
  }

  /**
   * Calculate total paid for a bill (within transaction)
   */
  private async calculateTotalPaid(
    tx: any,
    billId: string,
  ): Promise<Decimal> {
    const payments = await tx.payment.findMany({
      where: {
        billId,
        status: 'SUCCESS',
      },
    });

    return payments.reduce(
      (sum: Decimal, payment: any) =>
        MonetaryUtil.add(sum, payment.amount.toString()),
      MonetaryUtil.toDecimal('0'),
    );
  }
}
