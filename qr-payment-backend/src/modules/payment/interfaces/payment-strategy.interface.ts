/**
 * Payment Strategy Interface
 * Strategy pattern for different payment types
 */

import { Decimal } from 'decimal.js';

export interface PaymentCalculation {
  amount: Decimal;
  allocations: Array<{
    billItemId: string;
    quantity: number;
    amount: Decimal;
  }>;
}

export interface IPaymentStrategy {
  /**
   * Calculate payment amount and allocations
   */
  calculate(billId: string): Promise<PaymentCalculation>;

  /**
   * Validate payment request
   */
  validate(billId: string, requestedAmount: Decimal): Promise<void>;
}
