/**
 * Mock Payment Provider
 * Simulates payment gateway for testing
 */

import { Injectable } from '@nestjs/common';
import { AppLoggerService } from '../../../logger/logger.service';
import { IPaymentProvider, PaymentRequest, PaymentResponse } from '../interfaces/payment-provider.interface';
import { CryptoUtil } from '../../../common/utils/crypto.util';

// Test card tokens
const TEST_CARDS = {
  SUCCESS: 'mock-card-token-4242',
  DECLINE: 'mock-card-token-0000',
  INSUFFICIENT_FUNDS: 'mock-card-token-0001',
  REQUIRES_3DS: 'mock-card-token-3ds',
  TIMEOUT: 'mock-card-token-timeout',
} as const;

@Injectable()
export class MockPaymentProvider implements IPaymentProvider {
  private readonly logger = new AppLoggerService();

  constructor() {
    this.logger.setContext('MockPaymentProvider');
  }

  /**
   * Process payment (mock implementation)
   */
  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    this.logger.log('Processing payment', {
      paymentId: request.paymentId,
      amount: request.amount,
      currency: request.currency,
    });

    // Simulate network delay
    await this.delay(request.cardToken === TEST_CARDS.TIMEOUT ? 5000 : 500);

    // Generate mock transaction ID
    const transactionId = `mock-txn-${CryptoUtil.generateToken(8)}`;

    // Determine response based on card token
    switch (request.cardToken) {
      case TEST_CARDS.SUCCESS:
        this.logger.log('Payment successful', { transactionId });
        return {
          success: true,
          status: 'SUCCESS',
          transactionId,
        };

      case TEST_CARDS.DECLINE:
        this.logger.warn('Payment declined', { transactionId });
        return {
          success: false,
          status: 'FAILED',
          transactionId,
          errorCode: 'CARD_DECLINED',
          errorMessage: 'Card was declined',
        };

      case TEST_CARDS.INSUFFICIENT_FUNDS:
        this.logger.warn('Insufficient funds', { transactionId });
        return {
          success: false,
          status: 'FAILED',
          transactionId,
          errorCode: 'INSUFFICIENT_FUNDS',
          errorMessage: 'Insufficient funds',
        };

      case TEST_CARDS.REQUIRES_3DS:
        this.logger.log('3D Secure required', { transactionId });
        return {
          success: false,
          status: 'REQUIRES_ACTION',
          transactionId,
          redirectUrl: `https://mock-3ds.example.com/auth/${transactionId}`,
        };

      case TEST_CARDS.TIMEOUT:
        // After delay, return success
        this.logger.log('Payment successful after timeout', { transactionId });
        return {
          success: true,
          status: 'SUCCESS',
          transactionId,
        };

      default:
        // Unknown card token - decline
        this.logger.warn('Unknown card token', { cardToken: request.cardToken });
        return {
          success: false,
          status: 'FAILED',
          errorCode: 'INVALID_CARD',
          errorMessage: 'Invalid card token',
        };
    }
  }

  /**
   * Get payment status (mock implementation)
   */
  async getPaymentStatus(transactionId: string): Promise<PaymentResponse> {
    this.logger.debug('Getting payment status', { transactionId });

    // Mock: all transactions are successful
    return {
      success: true,
      status: 'SUCCESS',
      transactionId,
    };
  }

  /**
   * Cancel payment (mock implementation)
   */
  async cancelPayment(transactionId: string): Promise<void> {
    this.logger.log('Payment canceled', { transactionId });
    // Mock: instant cancellation
  }

  /**
   * Verify webhook signature (mock implementation)
   */
  verifyWebhookSignature(signature: string, payload: string): boolean {
    // Mock: always valid
    return true;
  }

  /**
   * Simulate network delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
