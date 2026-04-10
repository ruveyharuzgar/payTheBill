/**
 * Monetary utility functions
 * CRITICAL: All monetary calculations must use Decimal to avoid floating-point errors
 */

import { Decimal } from 'decimal.js';
import { DECIMAL_PLACES } from '../constants';

// Configure Decimal.js for financial calculations
Decimal.set({
  precision: 20,
  rounding: Decimal.ROUND_HALF_UP,
  toExpNeg: -9e15,
  toExpPos: 9e15,
  minE: -9e15,
  maxE: 9e15,
});

export class MonetaryUtil {
  /**
   * Create a Decimal from string or number
   * Always use string for precision
   */
  static toDecimal(value: string | number | Decimal): Decimal {
    if (value instanceof Decimal) {
      return value;
    }
    return new Decimal(value.toString());
  }

  /**
   * Add two monetary values
   */
  static add(a: string | number | Decimal, b: string | number | Decimal): Decimal {
    return this.toDecimal(a).plus(this.toDecimal(b));
  }

  /**
   * Subtract two monetary values
   */
  static subtract(a: string | number | Decimal, b: string | number | Decimal): Decimal {
    return this.toDecimal(a).minus(this.toDecimal(b));
  }

  /**
   * Multiply monetary value
   */
  static multiply(a: string | number | Decimal, b: string | number | Decimal): Decimal {
    return this.toDecimal(a).times(this.toDecimal(b));
  }

  /**
   * Divide monetary value
   */
  static divide(a: string | number | Decimal, b: string | number | Decimal): Decimal {
    return this.toDecimal(a).dividedBy(this.toDecimal(b));
  }

  /**
   * Round to specified decimal places (default: 2 for TRY)
   */
  static round(value: string | number | Decimal, decimalPlaces: number = DECIMAL_PLACES): Decimal {
    return this.toDecimal(value).toDecimalPlaces(decimalPlaces, Decimal.ROUND_HALF_UP);
  }

  /**
   * Compare two monetary values
   * Returns: -1 if a < b, 0 if a === b, 1 if a > b
   */
  static compare(a: string | number | Decimal, b: string | number | Decimal): number {
    return this.toDecimal(a).comparedTo(this.toDecimal(b));
  }

  /**
   * Check if a equals b
   */
  static equals(a: string | number | Decimal, b: string | number | Decimal): boolean {
    return this.toDecimal(a).equals(this.toDecimal(b));
  }

  /**
   * Check if a is greater than b
   */
  static greaterThan(a: string | number | Decimal, b: string | number | Decimal): boolean {
    return this.toDecimal(a).greaterThan(this.toDecimal(b));
  }

  /**
   * Check if a is greater than or equal to b
   */
  static greaterThanOrEqual(
    a: string | number | Decimal,
    b: string | number | Decimal,
  ): boolean {
    return this.toDecimal(a).greaterThanOrEqualTo(this.toDecimal(b));
  }

  /**
   * Check if a is less than b
   */
  static lessThan(a: string | number | Decimal, b: string | number | Decimal): boolean {
    return this.toDecimal(a).lessThan(this.toDecimal(b));
  }

  /**
   * Check if a is less than or equal to b
   */
  static lessThanOrEqual(a: string | number | Decimal, b: string | number | Decimal): boolean {
    return this.toDecimal(a).lessThanOrEqualTo(this.toDecimal(b));
  }

  /**
   * Check if value is zero
   */
  static isZero(value: string | number | Decimal): boolean {
    return this.toDecimal(value).isZero();
  }

  /**
   * Check if value is positive
   */
  static isPositive(value: string | number | Decimal): boolean {
    return this.toDecimal(value).isPositive();
  }

  /**
   * Check if value is negative
   */
  static isNegative(value: string | number | Decimal): boolean {
    return this.toDecimal(value).isNegative();
  }

  /**
   * Format monetary value for display
   */
  static format(value: string | number | Decimal, currency: string = 'TRY'): string {
    const decimal = this.round(value);
    return `${decimal.toFixed(DECIMAL_PLACES)} ${currency}`;
  }

  /**
   * Convert to string for storage
   */
  static toString(value: string | number | Decimal): string {
    return this.toDecimal(value).toFixed(DECIMAL_PLACES);
  }

  /**
   * Calculate percentage
   * Example: calculatePercentage(100, 0.09) = 9.00
   */
  static calculatePercentage(
    amount: string | number | Decimal,
    rate: string | number | Decimal,
  ): Decimal {
    return this.round(this.multiply(amount, rate));
  }

  /**
   * Split amount equally among count
   * Returns array of amounts, last one gets remainder
   */
  static splitEqually(
    amount: string | number | Decimal,
    count: number,
  ): { amounts: Decimal[]; remainder: Decimal } {
    if (count <= 0) {
      throw new Error('Count must be positive');
    }

    const total = this.toDecimal(amount);
    const perPerson = this.divide(total, count);
    const rounded = this.round(perPerson);

    const amounts: Decimal[] = [];
    let sum = new Decimal(0);

    // Give rounded amount to all but last person
    for (let i = 0; i < count - 1; i++) {
      amounts.push(rounded);
      sum = sum.plus(rounded);
    }

    // Last person gets remainder
    const lastAmount = total.minus(sum);
    amounts.push(this.round(lastAmount));

    const remainder = total.minus(amounts.reduce((acc, val) => acc.plus(val), new Decimal(0)));

    return { amounts, remainder };
  }

  /**
   * Allocate amount proportionally based on weights
   * Ensures sum of allocations equals total amount
   */
  static allocateProportionally(
    totalAmount: string | number | Decimal,
    weights: Array<string | number | Decimal>,
  ): Decimal[] {
    const total = this.toDecimal(totalAmount);
    const weightDecimals = weights.map((w) => this.toDecimal(w));
    const sumWeights = weightDecimals.reduce((acc, w) => acc.plus(w), new Decimal(0));

    if (sumWeights.isZero()) {
      throw new Error('Sum of weights cannot be zero');
    }

    const allocations: Decimal[] = [];
    let allocated = new Decimal(0);

    // Allocate proportionally to all but last
    for (let i = 0; i < weightDecimals.length - 1; i++) {
      const proportion = weightDecimals[i].dividedBy(sumWeights);
      const amount = this.round(total.times(proportion));
      allocations.push(amount);
      allocated = allocated.plus(amount);
    }

    // Last allocation gets remainder to ensure exact total
    const lastAmount = this.round(total.minus(allocated));
    allocations.push(lastAmount);

    return allocations;
  }

  /**
   * Sum array of monetary values
   */
  static sum(values: Array<string | number | Decimal>): Decimal {
    const result: Decimal = values.reduce((acc, val) => {
      const decimalAcc = acc instanceof Decimal ? acc : this.toDecimal(acc);
      return decimalAcc.plus(this.toDecimal(val));
    }, new Decimal(0) as Decimal) as Decimal;
    return result;
  }

  /**
   * Get maximum value
   */
  static max(...values: Array<string | number | Decimal>): Decimal {
    if (values.length === 0) {
      throw new Error('Cannot get max of empty array');
    }
    const initial = this.toDecimal(values[0]);
    const result: Decimal = values.reduce((max, val) => {
      const decimal = this.toDecimal(val);
      return decimal.greaterThan(max) ? decimal : max;
    }, initial as Decimal) as Decimal;
    return result;
  }

  /**
   * Get minimum value
   */
  static min(...values: Array<string | number | Decimal>): Decimal {
    if (values.length === 0) {
      throw new Error('Cannot get min of empty array');
    }
    const initial = this.toDecimal(values[0]);
    const result: Decimal = values.reduce((min, val) => {
      const decimal = this.toDecimal(val);
      return decimal.lessThan(min) ? decimal : min;
    }, initial as Decimal) as Decimal;
    return result;
  }
}
