/**
 * Payment Validator Service
 * Validates payment requests
 */

import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { PrismaService } from '../../../database/prisma.service';
import { AppConfigService } from '../../../config/config.service';
import { AppLoggerService } from '../../../logger/logger.service';
import { MonetaryUtil } from '../../../common/utils/monetary.util';
import {
  BillNotFoundException,
  BillAlreadyPaidException,
  BillLockedException,
  OverpaymentAttemptException,
  ValidationException,
} from '../../../common/exceptions/base.exception';

@Injectable()
export class PaymentValidatorService {
  private readonly logger = new AppLoggerService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: AppConfigService,
  ) {
    this.logger.setContext('PaymentValidatorService');
  }

  /**
   * Validate payment request
   */
  async validatePaymentRequest(
    billId: string,
    sessionBillId: string,
    amount: Decimal,
  ): Promise<void> {
    // Validate session-bill association
    if (billId !== sessionBillId) {
      this.logger.warn('Session-bill mismatch', { billId, sessionBillId });
      throw new ValidationException('Session not associated with this bill');
    }

    // Get bill
    const bill = await this.prisma.bill.findUnique({
      where: { id: billId },
    });

    if (!bill) {
      throw new BillNotFoundException(billId);
    }

    // Check bill status
    if (bill.status === 'PAID') {
      throw new BillAlreadyPaidException(billId);
    }

    if (bill.status === 'LOCKED') {
      throw new BillLockedException(billId);
    }

    if (bill.status === 'CANCELED') {
      throw new ValidationException('Bill is canceled');
    }

    // Validate amount
    this.validateAmount(amount);

    // Check remaining balance
    await this.validateRemainingBalance(billId, amount);
  }

  /**
   * Validate amount
   */
  private validateAmount(amount: Decimal): void {
    const minAmount = MonetaryUtil.toDecimal(this.configService.minPaymentAmount);
    const maxAmount = MonetaryUtil.toDecimal(this.configService.maxPaymentAmount);

    if (MonetaryUtil.lessThan(amount, minAmount)) {
      throw new ValidationException(
        `Amount must be at least ${MonetaryUtil.toString(minAmount)}`,
      );
    }

    if (MonetaryUtil.greaterThan(amount, maxAmount)) {
      throw new ValidationException(
        `Amount must not exceed ${MonetaryUtil.toString(maxAmount)}`,
      );
    }

    if (MonetaryUtil.isZero(amount) || MonetaryUtil.isNegative(amount)) {
      throw new ValidationException('Amount must be positive');
    }
  }

  /**
   * Validate remaining balance
   */
  private async validateRemainingBalance(billId: string, requestedAmount: Decimal): Promise<void> {
    const remainingBalance = await this.calculateRemainingBalance(billId);

    if (MonetaryUtil.greaterThan(requestedAmount, remainingBalance)) {
      this.logger.warn('Overpayment attempt detected', {
        billId,
        requested: MonetaryUtil.toString(requestedAmount),
        remaining: MonetaryUtil.toString(remainingBalance),
      });

      throw new OverpaymentAttemptException(
        billId,
        MonetaryUtil.toString(requestedAmount),
        MonetaryUtil.toString(remainingBalance),
      );
    }
  }

  /**
   * Calculate remaining balance for a bill
   */
  async calculateRemainingBalance(billId: string): Promise<Decimal> {
    const bill = await this.prisma.bill.findUnique({
      where: { id: billId },
    });

    if (!bill) {
      throw new BillNotFoundException(billId);
    }

    // Get successful payments
    const payments = await this.prisma.payment.findMany({
      where: {
        billId,
        status: 'SUCCESS',
      },
    });

    const totalPaid = payments.reduce(
      (sum, payment) => MonetaryUtil.add(sum, payment.amount.toString()),
      MonetaryUtil.toDecimal('0'),
    );

    return MonetaryUtil.subtract(bill.grandTotal.toString(), totalPaid);
  }
}
