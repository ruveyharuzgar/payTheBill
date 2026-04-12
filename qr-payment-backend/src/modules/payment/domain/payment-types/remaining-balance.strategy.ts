/**
 * Remaining Balance Payment Strategy
 * Allows partial payments up to remaining balance
 */

import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { IPaymentStrategy, PaymentCalculation } from '../../interfaces/payment-strategy.interface';
import { BillRepository } from '../../../bill/bill.repository';
import { MonetaryUtil } from '../../../../common/utils/monetary.util';
import { AppLoggerService } from '../../../../logger/logger.service';
import { ValidationException, BillNotFoundException } from '../../../../common/exceptions/base.exception';

@Injectable()
export class RemainingBalanceStrategy implements IPaymentStrategy {
  private readonly logger = new AppLoggerService();

  constructor(private readonly billRepository: BillRepository) {
    this.logger.setContext('RemainingBalanceStrategy');
  }

  /**
   * Calculate payment - for REMAINING type, we don't calculate, we validate
   * This method is called by orchestrator but amount comes from request
   */
  async calculate(billId: string): Promise<PaymentCalculation> {
    const bill = await this.billRepository.findByIdWithItems(billId);

    if (!bill) {
      throw new BillNotFoundException(billId);
    }

    // Calculate remaining balance
    const totalPaid = await this.billRepository.calculateTotalPaid(billId);
    const remainingBalance = MonetaryUtil.subtract(
      bill.grandTotal.toString(),
      totalPaid,
    );

    // For REMAINING type, return remaining balance
    // Actual amount will be validated in validate() method
    const allocations = this.allocateProportionally(
      bill.items,
      MonetaryUtil.toDecimal(remainingBalance),
    );

    return {
      amount: MonetaryUtil.toDecimal(remainingBalance),
      allocations,
    };
  }

  /**
   * Validate partial payment request
   */
  async validate(billId: string, requestedAmount: Decimal): Promise<void> {
    const bill = await this.billRepository.findByIdWithItems(billId);

    if (!bill) {
      throw new BillNotFoundException(billId);
    }

    // Calculate remaining balance
    const totalPaid = await this.billRepository.calculateTotalPaid(billId);
    const remainingBalance = MonetaryUtil.toDecimal(
      MonetaryUtil.subtract(bill.grandTotal.toString(), totalPaid),
    );

    // Validate requested amount doesn't exceed remaining balance
    if (requestedAmount.greaterThan(remainingBalance)) {
      this.logger.warn('Amount exceeds remaining balance', {
        billId,
        requested: MonetaryUtil.toString(requestedAmount),
        remaining: MonetaryUtil.toString(remainingBalance),
      });
      throw new ValidationException(
        `Amount exceeds remaining balance. Remaining: ${MonetaryUtil.toString(remainingBalance)}`,
      );
    }

    // Validate minimum amount
    const minAmount = new Decimal('1.00');
    if (requestedAmount.lessThan(minAmount)) {
      throw new ValidationException('Minimum payment amount is 1.00 TRY');
    }

    this.logger.log('Partial payment validated', {
      billId,
      amount: MonetaryUtil.toString(requestedAmount),
      remainingBalance: MonetaryUtil.toString(remainingBalance),
    });
  }

  private allocateProportionally(
    items: any[],
    paymentAmount: Decimal,
  ): Array<{ billItemId: string; quantity: number; amount: Decimal }> {
    const allocations: Array<{ billItemId: string; quantity: number; amount: Decimal }> = [];

    // Calculate total remaining for all items
    let totalRemaining = new Decimal(0);
    const itemsWithRemaining = items.map((item) => {
      const itemTotal = new Decimal(item.total.toString());
      const remaining = itemTotal; // Simplified - should track per-item payments
      totalRemaining = totalRemaining.plus(remaining);
      return { ...item, remaining };
    });

    // Allocate proportionally
    let allocated = new Decimal(0);
    for (let i = 0; i < itemsWithRemaining.length; i++) {
      const item = itemsWithRemaining[i];
      let itemAllocation: Decimal;

      if (i === itemsWithRemaining.length - 1) {
        // Last item gets remainder to avoid rounding issues
        itemAllocation = paymentAmount.minus(allocated);
      } else {
        // Proportional allocation
        const proportion = item.remaining.dividedBy(totalRemaining);
        itemAllocation = paymentAmount.times(proportion);
        itemAllocation = MonetaryUtil.round(itemAllocation);
      }

      if (itemAllocation.greaterThan(0)) {
        allocations.push({
          billItemId: item.id,
          quantity: item.quantity,
          amount: itemAllocation,
        });
        allocated = allocated.plus(itemAllocation);
      }
    }

    return allocations;
  }
}
