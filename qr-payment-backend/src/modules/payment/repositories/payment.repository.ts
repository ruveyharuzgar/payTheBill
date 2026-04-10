/**
 * Payment Repository
 * Data access layer for payments
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { Payment, PaymentStatus, PaymentType } from '@prisma/client';
import { Decimal } from 'decimal.js';

export interface CreatePaymentData {
  billId: string;
  sessionId: string;
  type: PaymentType;
  amount: Decimal;
  currency: string;
  providerName: string;
  metadata?: object;
}

export interface CreatePaymentAttemptData {
  paymentId: string;
  attemptNumber: number;
  requestPayload: object;
  responsePayload?: object;
  status: string;
  errorCode?: string;
  errorMessage?: string;
  providerRequestId?: string;
  duration?: number;
}

@Injectable()
export class PaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create payment record
   */
  async createPayment(data: CreatePaymentData): Promise<Payment> {
    return this.prisma.payment.create({
      data: {
        billId: data.billId,
        sessionId: data.sessionId,
        type: data.type,
        status: 'CREATED',
        amount: data.amount.toString(),
        currency: data.currency,
        providerName: data.providerName,
        metadata: data.metadata || {},
      },
    });
  }

  /**
   * Update payment status
   */
  async updatePaymentStatus(
    paymentId: string,
    status: PaymentStatus,
    providerPaymentId?: string,
    redirectUrl?: string,
  ): Promise<Payment> {
    const updateData: {
      status: PaymentStatus;
      providerPaymentId?: string;
      redirectUrl?: string;
      initiatedAt?: Date;
      completedAt?: Date;
    } = { status };

    if (providerPaymentId) {
      updateData.providerPaymentId = providerPaymentId;
    }

    if (redirectUrl) {
      updateData.redirectUrl = redirectUrl;
    }

    if (status === 'INITIATED') {
      updateData.initiatedAt = new Date();
    }

    if (status === 'SUCCESS' || status === 'FAILED') {
      updateData.completedAt = new Date();
    }

    return this.prisma.payment.update({
      where: { id: paymentId },
      data: updateData,
    });
  }

  /**
   * Create payment attempt
   */
  async createPaymentAttempt(data: CreatePaymentAttemptData): Promise<void> {
    await this.prisma.paymentAttempt.create({
      data: {
        paymentId: data.paymentId,
        attemptNumber: data.attemptNumber,
        requestPayload: data.requestPayload,
        responsePayload: data.responsePayload || {},
        status: data.status,
        errorCode: data.errorCode,
        errorMessage: data.errorMessage,
        providerRequestId: data.providerRequestId,
        duration: data.duration,
      },
    });
  }

  /**
   * Find payment by ID
   */
  async findById(paymentId: string): Promise<Payment | null> {
    return this.prisma.payment.findUnique({
      where: { id: paymentId },
    });
  }

  /**
   * Find payment by provider payment ID
   */
  async findByProviderPaymentId(providerPaymentId: string): Promise<Payment | null> {
    return this.prisma.payment.findUnique({
      where: { providerPaymentId },
    });
  }

  /**
   * Get payment attempts
   */
  async getPaymentAttempts(paymentId: string): Promise<number> {
    return this.prisma.paymentAttempt.count({
      where: { paymentId },
    });
  }
}
