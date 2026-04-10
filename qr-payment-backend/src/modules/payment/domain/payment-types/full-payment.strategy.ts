/**
 * Full Payment Strategy
 * Pays entire remaining balance of bill
 */

import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { PrismaService } from '../../../../database/prisma.service';
import { AppLoggerService } from '../../../../logger/logger.service';
import { MonetaryUtil } from '../../../../common/utils/monetary.util';
import { BillNotFoundException, OverpaymentAttemptException } from '../../../../common/exceptions/base.exception';
import { IPaymentStrategy, PaymentCalculation } from '../../interfaces/payment-strategy.interface';

@Injectable()
export class FullPaymentStrategy implements IPaymentStrategy {
  private readonly logger = new AppLoggerService();

  constructor(private readonly prisma: PrismaService) {
    this.logger.setContext('FullPaymentStrategy');
  }

  /**
   * Calculate full payment amount and allocations
   */
  async calculate(billId: string): Promise<PaymentCalculation> {
    // Get bill with items
    const bill = await this.prisma.bill.findUnique({
      where: { id: billId },
      include: {
        items: {
          where: {
            remainingQuantity: { gt: 0 },
          },
        },
      },
    });

    if (!bill) {
      throw new BillNotFoundException(billId);
    }

    // Calculate total paid so far
    const paidPayments = await this.prisma.payment.findMany({
      where: {
        billId,
        status: 'SUCCESS',
      },
    });

    const totalPaid = paidPayments.reduce(
      (sum, payment) => MonetaryUtil.add(sum, payment.amount.toString()),
      MonetaryUtil.toDecimal('0'),
    );

    // Calculate remaining balance
    const remainingBalance = MonetaryUtil.subtract(bill.grandTotal.toString(), totalPaid);

    // If nothing to pay
    if (MonetaryUtil.isZero(remainingBalance) || MonetaryUtil.isNegative(remainingBalance)) {
      this.logger.warn('Bill already fully paid', { billId });
      throw new OverpaymentAttemptException(
        billId,
        '0.00',
        MonetaryUtil.toString(remainingBalance),
      );
    }

    // Get unpaid items
    const unpaidItems = bill.items.filter((item) => item.remainingQuantity > 0);

    if (unpaidItems.length === 0) {
      throw new Error('No unpaid items found');
    }

    // Calculate weights for proportional allocation
    const weights = unpaidItems.map((item) =>
      MonetaryUtil.multiply(item.unitPrice.toString(), item.remainingQuantity),
    );

    // Allocate proportionally
    const allocatedAmounts = MonetaryUtil.allocateProportionally(remainingBalance, weights);

    // Create allocations
    const allocations = unpaidItems.map((item, index) => ({
      billItemId: item.id,
      quantity: item.remainingQuantity,
      amount: allocatedAmounts[index],
    }));

    this.logger.log('Full payment calculated', {
      billId,
      amount: MonetaryUtil.toString(remainingBalance),
      itemCount: allocations.length,
    });

    return {
      amount: remainingBalance,
      allocations,
    };
  }

  /**
   * Validate full payment request
   */
  async validate(billId: string, requestedAmount: Decimal): Promise<void> {
    const calculation = await this.calculate(billId);

    // Requested amount must match calculated amount
    if (!MonetaryUtil.equals(requestedAmount, calculation.amount)) {
      this.logger.warn('Amount mismatch for full payment', {
        billId,
        requested: MonetaryUtil.toString(requestedAmount),
        expected: MonetaryUtil.toString(calculation.amount),
      });

      throw new Error(
        `Amount mismatch. Expected: ${MonetaryUtil.toString(calculation.amount)}, ` +
          `Requested: ${MonetaryUtil.toString(requestedAmount)}`,
      );
    }
  }
}
