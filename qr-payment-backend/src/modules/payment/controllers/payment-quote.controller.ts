/**
 * Payment Quote Controller
 * Provides payment quotes before initiation
 */

import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { SessionGuard } from '../../session/session.guard';
import { Session } from '../../session/session.decorator';
import { PaymentQuoteDto, PaymentQuoteResponseDto } from '../dto/payment-quote.dto';
import { FullPaymentStrategy } from '../domain/payment-types/full-payment.strategy';
import { RemainingBalanceStrategy } from '../domain/payment-types/remaining-balance.strategy';
import { PrismaService } from '../../../database/prisma.service';
import { MonetaryUtil } from '../../../common/utils/monetary.util';
import { BillNotFoundException } from '../../../common/exceptions/base.exception';

@ApiTags('payments')
@Controller('public/payments')
@UseGuards(SessionGuard)
export class PaymentQuoteController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fullPaymentStrategy: FullPaymentStrategy,
    private readonly remainingBalanceStrategy: RemainingBalanceStrategy,
  ) {}

  @Post('quote')
  @Throttle({ default: { limit: 30, ttl: 60000 } }) // 30 requests per minute
  @ApiOperation({ summary: 'Get payment quote' })
  @ApiHeader({ name: 'X-Session-Token', required: true })
  @ApiResponse({ status: 200, description: 'Payment quote', type: PaymentQuoteResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Invalid session' })
  @ApiResponse({ status: 404, description: 'Bill not found' })
  async getQuote(
    @Body() dto: PaymentQuoteDto,
    @Session() session: { id: string; billId: string },
  ): Promise<PaymentQuoteResponseDto> {
    // Validate session-bill association
    if (dto.billId !== session.billId) {
      throw new Error('Session not associated with this bill');
    }

    // Get strategy
    const strategy =
      dto.type === 'FULL' ? this.fullPaymentStrategy : this.remainingBalanceStrategy;

    // Calculate
    const calculation = await strategy.calculate(dto.billId);

    // Get bill for breakdown
    const bill = await this.prisma.bill.findUnique({
      where: { id: dto.billId },
      include: {
        items: {
          where: {
            remainingQuantity: { gt: 0 },
          },
        },
      },
    });

    if (!bill) {
      throw new BillNotFoundException(dto.billId);
    }

    // Calculate breakdown proportionally
    const totalAmount = calculation.amount;
    const subtotalRatio = MonetaryUtil.divide(bill.subtotal.toString(), bill.grandTotal.toString());
    const taxRatio = MonetaryUtil.divide(bill.taxAmount.toString(), bill.grandTotal.toString());
    const serviceChargeRatio = MonetaryUtil.divide(
      bill.serviceCharge.toString(),
      bill.grandTotal.toString(),
    );

    const subtotal = MonetaryUtil.round(MonetaryUtil.multiply(totalAmount, subtotalRatio));
    const tax = MonetaryUtil.round(MonetaryUtil.multiply(totalAmount, taxRatio));
    const serviceCharge = MonetaryUtil.round(
      MonetaryUtil.multiply(totalAmount, serviceChargeRatio),
    );

    // Map items
    const items = calculation.allocations.map((alloc) => {
      const item = bill.items.find((i) => i.id === alloc.billItemId)!;
      return {
        itemId: item.id,
        name: item.name,
        quantity: alloc.quantity,
        amount: MonetaryUtil.toString(alloc.amount),
      };
    });

    return {
      amount: MonetaryUtil.toString(totalAmount),
      currency: bill.currency,
      breakdown: {
        subtotal: MonetaryUtil.toString(subtotal),
        tax: MonetaryUtil.toString(tax),
        serviceCharge: MonetaryUtil.toString(serviceCharge),
      },
      items,
    };
  }
}
