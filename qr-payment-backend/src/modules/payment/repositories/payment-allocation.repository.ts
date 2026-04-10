/**
 * Payment Allocation Repository
 * Handles payment-to-item allocations
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { Prisma } from '@prisma/client';
import { Decimal } from 'decimal.js';

export interface AllocationData {
  billItemId: string;
  quantity: number;
  amount: Decimal;
}

@Injectable()
export class PaymentAllocationRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create payment allocations and update bill items
   * CRITICAL: Must be called within a transaction
   */
  async createAllocations(
    tx: Prisma.TransactionClient,
    paymentId: string,
    allocations: AllocationData[],
    currency: string,
  ): Promise<void> {
    // Create allocation records
    await tx.paymentAllocation.createMany({
      data: allocations.map((alloc) => ({
        paymentId,
        billItemId: alloc.billItemId,
        quantity: alloc.quantity,
        amount: alloc.amount.toString(),
        currency,
      })),
    });

    // Update bill items paid quantities
    for (const alloc of allocations) {
      await tx.billItem.update({
        where: { id: alloc.billItemId },
        data: {
          paidQuantity: { increment: alloc.quantity },
          remainingQuantity: { decrement: alloc.quantity },
        },
      });
    }
  }

  /**
   * Get allocations for a payment
   */
  async getAllocations(paymentId: string): Promise<AllocationData[]> {
    const allocations = await this.prisma.paymentAllocation.findMany({
      where: { paymentId },
    });

    return allocations.map((alloc) => ({
      billItemId: alloc.billItemId,
      quantity: alloc.quantity,
      amount: new Decimal(alloc.amount.toString()),
    }));
  }
}
