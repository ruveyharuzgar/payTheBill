import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString, IsUUID, Matches } from 'class-validator';
import { PaymentType } from '@prisma/client';

export class InitiatePaymentDto {
  @ApiProperty({ example: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  billId: string;

  @ApiProperty({ enum: ['FULL', 'REMAINING'], example: 'FULL' })
  @IsEnum(['FULL', 'REMAINING'])
  @IsNotEmpty()
  type: 'FULL' | 'REMAINING';

  @ApiProperty({ example: '490.50' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d+\.\d{2}$/, { message: 'Amount must be in format: 123.45' })
  amount: string;

  @ApiProperty({
    example: 'mock-card-token-4242',
    description: 'Card token from payment provider',
  })
  @IsString()
  @IsNotEmpty()
  cardToken: string;
}
