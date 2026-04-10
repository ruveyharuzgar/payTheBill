import { ApiProperty } from '@nestjs/swagger';

export class PaymentResponseDto {
  @ApiProperty({ example: 'uuid' })
  paymentId: string;

  @ApiProperty({ example: 'SUCCESS', enum: ['SUCCESS', 'FAILED', 'PENDING', 'REQUIRES_ACTION'] })
  status: string;

  @ApiProperty({ example: '490.50' })
  amount: string;

  @ApiProperty({ example: 'TRY' })
  currency: string;

  @ApiProperty({ example: 'Payment successful' })
  message: string;

  @ApiProperty({ example: 'provider-txn-123', required: false })
  transactionId?: string;

  @ApiProperty({ example: 'https://3dsecure.example.com/...', required: false })
  redirectUrl?: string;

  @ApiProperty({ example: '2024-01-01T12:00:00Z' })
  createdAt: string;
}

export class PaymentStatusResponseDto {
  @ApiProperty({ example: 'uuid' })
  paymentId: string;

  @ApiProperty({ example: 'SUCCESS' })
  status: string;

  @ApiProperty({ example: '490.50' })
  amount: string;

  @ApiProperty({ example: 'TRY' })
  currency: string;

  @ApiProperty({ example: '2024-01-01T12:00:00Z' })
  createdAt: string;

  @ApiProperty({ example: '2024-01-01T12:00:05Z', required: false })
  completedAt?: string;
}
