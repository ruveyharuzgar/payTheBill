import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ValidateQrDto {
  @ApiProperty({
    description: 'Signed QR token from table',
    example: 'eyJkYXRhIjp7InRhYmxlSWQiOiJ1dWlkIn0sInRpbWVzdGFtcCI6MTcwNDEwMDAwMDAwMH0.signature',
  })
  @IsString()
  @IsNotEmpty()
  token: string;
}
