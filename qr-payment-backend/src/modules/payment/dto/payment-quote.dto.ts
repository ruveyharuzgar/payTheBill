import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';

export class PaymentQuoteDto {
  @ApiProperty({ example: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  billId: string;

  @ApiProperty({ enum: ['FULL', 'REMAINING'], example: 'FULL' })
  @IsEnum(['FULL', 'REMAINING'])
  @IsNotEmpty()
  type: 'FULL' | 'REMAINING';
}

class QuoteBreakdownDto {
  @ApiProperty({ example: '450.00' })
  subtotal: string;

  @ApiProperty({ example: '40.50' })
  tax: string;

  @ApiProperty({ example: '0.00' })
  serviceCharge: string;
}

class QuoteItemDto {
  @ApiProperty({ example: 'uuid' })
  itemId: string;

  @ApiProperty({ example: 'Izgara Köfte' })
  name: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: '261.60' })
  amount: string;
}

export class PaymentQuoteResponseDto {
  @ApiProperty({ example: '490.50' })
  amount: string;

  @ApiProperty({ example: 'TRY' })
  currency: string;

  @ApiProperty({ type: QuoteBreakdownDto })
  breakdown: QuoteBreakdownDto;

  @ApiProperty({ type: [QuoteItemDto] })
  items: QuoteItemDto[];
}
