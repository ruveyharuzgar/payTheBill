/**
 * Payment State Machine
 * Defines valid payment state transitions
 */

import { PaymentStatus } from '@prisma/client';

type StateTransition = {
  from: PaymentStatus;
  to: PaymentStatus;
};

const VALID_TRANSITIONS: StateTransition[] = [
  // From CREATED
  { from: 'CREATED', to: 'INITIATED' },

  // From INITIATED
  { from: 'INITIATED', to: 'REQUIRES_ACTION' },
  { from: 'INITIATED', to: 'PENDING' },
  { from: 'INITIATED', to: 'SUCCESS' },
  { from: 'INITIATED', to: 'FAILED' },

  // From REQUIRES_ACTION
  { from: 'REQUIRES_ACTION', to: 'PENDING' },
  { from: 'REQUIRES_ACTION', to: 'FAILED' },

  // From PENDING
  { from: 'PENDING', to: 'SUCCESS' },
  { from: 'PENDING', to: 'FAILED' },

  // To CANCELED (from any non-final state)
  { from: 'CREATED', to: 'CANCELED' },
  { from: 'INITIATED', to: 'CANCELED' },
  { from: 'REQUIRES_ACTION', to: 'CANCELED' },
  { from: 'PENDING', to: 'CANCELED' },

  // To EXPIRED (from any non-final state)
  { from: 'CREATED', to: 'EXPIRED' },
  { from: 'INITIATED', to: 'EXPIRED' },
  { from: 'REQUIRES_ACTION', to: 'EXPIRED' },
  { from: 'PENDING', to: 'EXPIRED' },
];

const FINAL_STATES: PaymentStatus[] = ['SUCCESS', 'FAILED', 'CANCELED', 'EXPIRED'];

export class PaymentStateMachine {
  /**
   * Check if transition is valid
   */
  static isValidTransition(from: PaymentStatus, to: PaymentStatus): boolean {
    // Same state is always valid
    if (from === to) {
      return true;
    }

    // Cannot transition from final states
    if (FINAL_STATES.includes(from)) {
      return false;
    }

    // Check if transition exists in valid transitions
    return VALID_TRANSITIONS.some((t) => t.from === from && t.to === to);
  }

  /**
   * Check if state is final
   */
  static isFinalState(status: PaymentStatus): boolean {
    return FINAL_STATES.includes(status);
  }

  /**
   * Get possible next states
   */
  static getPossibleNextStates(from: PaymentStatus): PaymentStatus[] {
    if (FINAL_STATES.includes(from)) {
      return [];
    }

    return VALID_TRANSITIONS.filter((t) => t.from === from).map((t) => t.to);
  }

  /**
   * Validate state transition or throw error
   */
  static validateTransition(from: PaymentStatus, to: PaymentStatus): void {
    if (!this.isValidTransition(from, to)) {
      throw new Error(
        `Invalid payment state transition: ${from} → ${to}. ` +
          `Valid transitions from ${from}: ${this.getPossibleNextStates(from).join(', ')}`,
      );
    }
  }
}
