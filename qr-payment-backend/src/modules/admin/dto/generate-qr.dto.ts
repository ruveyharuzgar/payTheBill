import { IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GenerateQrDto {
  @ApiProperty({ description: 'Table ID to generate QR for' })
  @IsString()
  tableId: string;

  @ApiProperty({ description: 'QR token expiration in minutes', default: 60 })
  @IsNumber()
  @IsOptional()
  @Min(1)
  expiresInMinutes?: number;
}
