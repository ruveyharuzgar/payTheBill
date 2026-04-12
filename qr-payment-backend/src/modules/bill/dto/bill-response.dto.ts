import { ApiProperty } from '@nestjs/swagger';

export class BillItemResponseDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Izgara Köfte' })
  name: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: '120.00' })
  unitPrice: string;

  @ApiProperty({ example: '261.60' })
  total: string;

  @ApiProperty({ example: 0 })
  paidQuantity: number;

  @ApiProperty({ example: 2 })
  remainingQuantity: number;

  @ApiProperty({ example: true })
  canPay: boolean;
}

export class BillResponseDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 1 })
  tableNumber: number;

  @ApiProperty({ example: 'Lezzet Durağı' })
  restaurantName: string;

  @ApiProperty({ example: 'https://example.com/image.jpg' })
  restaurantImage: string;

  @ApiProperty({ example: 'OPEN' })
  status: string;

  @ApiProperty({ example: '450.00' })
  subtotal: string;

  @ApiProperty({ example: '40.50' })
  taxAmount: string;

  @ApiProperty({ example: '0.00' })
  serviceCharge: string;

  @ApiProperty({ example: '490.50' })
  grandTotal: string;

  @ApiProperty({ example: '490.50' })
  remainingBalance: string;

  @ApiProperty({ example: 'TRY' })
  currency: string;

  @ApiProperty({ type: [BillItemResponseDto] })
  items: BillItemResponseDto[];

  @ApiProperty({ example: '2024-01-01T10:00:00Z' })
  openedAt: string;
}
