/**
 * QR Controller
 * Handles QR token validation endpoint
 */

import { Controller, Post, Body, Ip, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { QrService } from './qr.service';
import { SessionService } from '../session/session.service';
import { PrismaService } from '../../database/prisma.service';
import { AppLoggerService } from '../../logger/logger.service';
import { ValidateQrDto } from './dto/validate-qr.dto';
import { QrResponseDto } from './dto/qr-response.dto';
import { BillNotFoundException } from '../../common/exceptions/base.exception';
import { MonetaryUtil } from '../../common/utils/monetary.util';

@ApiTags('qr')
@Controller('public/qr')
export class QrController {
  private readonly logger = new AppLoggerService();

  constructor(
    private readonly qrService: QrService,
    private readonly sessionService: SessionService,
    private readonly prisma: PrismaService,
  ) {
    this.logger.setContext('QrController');
  }

  @Post('validate')
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 requests per minute
  @ApiOperation({ summary: 'Validate QR token and create session' })
  @ApiResponse({ status: 200, description: 'QR validated, session created', type: QrResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid or expired QR token' })
  @ApiResponse({ status: 404, description: 'Bill not found' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async validateQr(
    @Body() dto: ValidateQrDto,
    @Ip() ipAddress: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<QrResponseDto> {
    // Validate QR token and extract table ID
    const tableId = this.qrService.validateQrToken(dto.token);

    // Get table with active bill
    const table = await this.prisma.table.findUnique({
      where: { id: tableId },
      include: {
        bills: {
          where: {
            status: {
              in: ['OPEN', 'PARTIALLY_PAID'],
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
    });

    if (!table || table.bills.length === 0) {
      this.logger.warn('No active bill found for table', { tableId });
      throw new BillNotFoundException('No active bill found for this table');
    }

    const bill = table.bills[0];

    // Calculate remaining balance
    const paidPayments = await this.prisma.payment.findMany({
      where: {
        billId: bill.id,
        status: 'SUCCESS',
      },
    });

    const totalPaid = paidPayments.reduce(
      (sum, payment) => MonetaryUtil.add(sum, payment.amount.toString()),
      MonetaryUtil.toDecimal('0'),
    );

    const remainingBalance = MonetaryUtil.subtract(
      bill.grandTotal.toString(),
      totalPaid.toString(),
    );

    // Create customer session
    const session = await this.sessionService.createSession(
      bill.id,
      ipAddress,
      userAgent,
    );

    this.logger.log('QR validated and session created', {
      tableId,
      billId: bill.id,
      sessionId: session.id,
    });

    return {
      sessionId: session.id,
      sessionToken: session.token,
      expiresAt: session.expiresAt.toISOString(),
      bill: {
        id: bill.id,
        tableNumber: table.number,
        status: bill.status,
        subtotal: bill.subtotal.toString(),
        taxAmount: bill.taxAmount.toString(),
        grandTotal: bill.grandTotal.toString(),
        remainingBalance: MonetaryUtil.toString(remainingBalance),
        currency: bill.currency,
      },
    };
  }
}
