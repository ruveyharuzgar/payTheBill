/**
 * Bill Repository
 * Data access layer for bills
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { Bill, BillItem } from '@prisma/client';

export interface BillWithItems extends Bill {
  items: BillItem[];
  table: {
    number: number;
    restaurantName: string | null;
    restaurantImage: string | null;
  };
}

@Injectable()
export class BillRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find bill by ID with items and table
   */
  async findByIdWithItems(billId: string): Promise<BillWithItems | null> {
    return this.prisma.bill.findUnique({
      where: { id: billId },
      include: {
        items: {
          orderBy: {
            createdAt: 'asc',
          },
        },
        table: {
          select: {
            number: true,
            restaurantName: true,
            restaurantImage: true,
          },
        },
      },
    });
  }

  /**
   * Calculate total paid amount for a bill
   */
  async calculateTotalPaid(billId: string): Promise<string> {
    const payments = await this.prisma.payment.findMany({
      where: {
        billId,
        status: 'SUCCESS',
      },
      select: {
        amount: true,
      },
    });

    const total = payments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0,
    );

    return total.toFixed(2);
  }
}
