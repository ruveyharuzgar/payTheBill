/**
 * Bill Controller
 * Handles bill viewing endpoints
 */

import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { BillService } from './bill.service';
import { SessionGuard } from '../session/session.guard';
import { Session } from '../session/session.decorator';
import { BillResponseDto } from './dto/bill-response.dto';

@ApiTags('bills')
@Controller('public/bills')
@UseGuards(SessionGuard)
export class BillController {
  constructor(private readonly billService: BillService) {}

  @Get(':billId')
  @Throttle({ default: { limit: 30, ttl: 60000 } }) // 30 requests per minute
  @ApiOperation({ summary: 'Get bill details with items' })
  @ApiHeader({
    name: 'X-Session-Token',
    description: 'Session token from QR validation',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Bill details retrieved',
    type: BillResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid or expired session' })
  @ApiResponse({ status: 403, description: 'Session not associated with bill' })
  @ApiResponse({ status: 404, description: 'Bill not found' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async getBill(
    @Param('billId') billId: string,
    @Session() session: { id: string; billId: string },
  ): Promise<BillResponseDto> {
    return this.billService.getBillDetails(billId, session.billId);
  }
}
