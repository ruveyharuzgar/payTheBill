/**
 * Bill Service
 * Business logic for bill operations
 */

import { Injectable, ForbiddenException } from '@nestjs/common';
import { BillRepository } from './bill.repository';
import { AppLoggerService } from '../../logger/logger.service';
import { MonetaryUtil } from '../../common/utils/monetary.util';
import { BillNotFoundException } from '../../common/exceptions/base.exception';
import { BillResponseDto, BillItemResponseDto } from './dto/bill-response.dto';

@Injectable()
export class BillService {
  private readonly logger = new AppLoggerService();

  constructor(private readonly billRepository: BillRepository) {
    this.logger.setContext('BillService');
  }

  /**
   * Get bill details with items
   * Validates session-bill association
   */
  async getBillDetails(billId: string, sessionBillId: string): Promise<BillResponseDto> {
    // Validate session is for this bill
    if (billId !== sessionBillId) {
      this.logger.warn('Session-bill mismatch', {
        requestedBillId: billId,
        sessionBillId,
      });
      throw new ForbiddenException('Session not associated with this bill');
    }

    // Get bill with items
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

    // Map items
    const items: BillItemResponseDto[] = bill.items.map((item) => ({
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice.toString(),
      total: item.total.toString(),
      paidQuantity: item.paidQuantity,
      remainingQuantity: item.remainingQuantity,
      canPay: item.remainingQuantity > 0,
    }));

    this.logger.log('Bill details retrieved', {
      billId,
      itemCount: items.length,
      remainingBalance: MonetaryUtil.toString(remainingBalance),
    });

    return {
      id: bill.id,
      tableNumber: bill.table.number,
      restaurantName: bill.table.restaurantName || 'Restaurant',
      restaurantImage: bill.table.restaurantImage || '',
      status: bill.status,
      subtotal: bill.subtotal.toString(),
      taxAmount: bill.taxAmount.toString(),
      serviceCharge: bill.serviceCharge.toString(),
      grandTotal: bill.grandTotal.toString(),
      remainingBalance: MonetaryUtil.toString(remainingBalance),
      currency: bill.currency,
      items,
      openedAt: bill.openedAt.toISOString(),
    };
  }
}
