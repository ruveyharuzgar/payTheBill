import { ApiProperty } from '@nestjs/swagger';

class BillSummaryDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 1 })
  tableNumber: number;

  @ApiProperty({ example: 'OPEN' })
  status: string;

  @ApiProperty({ example: '450.00' })
  subtotal: string;

  @ApiProperty({ example: '40.50' })
  taxAmount: string;

  @ApiProperty({ example: '490.50' })
  grandTotal: string;

  @ApiProperty({ example: '490.50' })
  remainingBalance: string;

  @ApiProperty({ example: 'TRY' })
  currency: string;
}

export class QrResponseDto {
  @ApiProperty({ example: 'uuid' })
  sessionId: string;

  @ApiProperty({ example: 'secure-session-token-abc123' })
  sessionToken: string;

  @ApiProperty({ example: '2024-01-01T12:00:00Z' })
  expiresAt: string;

  @ApiProperty({ type: BillSummaryDto })
  bill: BillSummaryDto;
}
