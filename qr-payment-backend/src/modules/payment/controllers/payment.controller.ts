/**
 * Payment Controller
 * Handles payment initiation and status endpoints
 */

import { Controller, Post, Get, Body, Param, Headers, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PaymentService } from '../services/payment.service';
import { SessionGuard } from '../../session/session.guard';
import { Session } from '../../session/session.decorator';
import { InitiatePaymentDto } from '../dto/initiate-payment.dto';
import { PaymentResponseDto, PaymentStatusResponseDto } from '../dto/payment-response.dto';
import { ValidationException } from '../../../common/exceptions/base.exception';

@ApiTags('payments')
@Controller('public/payments')
@UseGuards(SessionGuard)
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('initiate')
  @Throttle({ default: { limit: 5, ttl: 900000 } }) // 5 requests per 15 minutes
  @ApiOperation({ summary: 'Initiate payment' })
  @ApiHeader({ name: 'X-Session-Token', required: true })
  @ApiHeader({ name: 'X-Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiResponse({ status: 200, description: 'Payment initiated', type: PaymentResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Invalid session' })
  @ApiResponse({ status: 402, description: 'Payment declined' })
  @ApiResponse({ status: 409, description: 'Concurrent payment conflict' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async initiatePayment(
    @Body() dto: InitiatePaymentDto,
    @Session() session: { id: string; billId: string },
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ): Promise<PaymentResponseDto> {
    if (!idempotencyKey) {
      throw new ValidationException('X-Idempotency-Key header is required');
    }

    // Validate UUID format
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(idempotencyKey)) {
      throw new ValidationException('X-Idempotency-Key must be a valid UUID v4');
    }

    return this.paymentService.initiatePayment(
      dto.billId,
      session.id,
      session.billId,
      dto.type,
      dto.amount,
      dto.cardToken,
      idempotencyKey,
    );
  }

  @Get(':paymentId/status')
  @Throttle({ default: { limit: 30, ttl: 60000 } }) // 30 requests per minute
  @ApiOperation({ summary: 'Get payment status' })
  @ApiHeader({ name: 'X-Session-Token', required: true })
  @ApiResponse({ status: 200, description: 'Payment status', type: PaymentStatusResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid session' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async getPaymentStatus(
    @Param('paymentId') paymentId: string,
  ): Promise<PaymentStatusResponseDto> {
    return this.paymentService.getPaymentStatus(paymentId);
  }
}
