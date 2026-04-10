/**
 * Remaining Balance Payment Strategy
 * Pays remaining balance (same as full payment for now)
 */

import { Injectable } from '@nestjs/common';
import { FullPaymentStrategy } from './full-payment.strategy';
import { IPaymentStrategy } from '../../interfaces/payment-strategy.interface';

/**
 * Remaining balance is essentially the same as full payment
 * Both pay the entire remaining balance
 * Kept separate for semantic clarity and future customization
 */
@Injectable()
export class RemainingBalanceStrategy extends FullPaymentStrategy implements IPaymentStrategy {
  // Inherits all behavior from FullPaymentStrategy
  // Can be customized in future if needed
}
