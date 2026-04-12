import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '../../database/prisma.service';
import { QrService } from '../qr/qr.service';
import { AppLoggerService } from '../../logger/logger.service';
import { CryptoUtil } from '../../common/utils/crypto.util';
import { CreateBillDto } from './dto/create-bill.dto';
import { GenerateQrDto } from './dto/generate-qr.dto';

@ApiTags('admin')
@Controller('admin')
export class AdminController {
  private readonly logger = new AppLoggerService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly qrService: QrService,
  ) {
    this.logger.setContext('AdminController');
  }

  @Post('bills')
  @ApiOperation({ summary: 'Create a test bill' })
  @ApiResponse({ status: 201, description: 'Bill created successfully' })
  async createBill(@Body() dto: CreateBillDto) {
    const { tableNumber, restaurantName, restaurantImage, items, subtotal, tax, serviceCharge, discount, grandTotal } = dto;

    // Create or get table
    let table = await this.prisma.table.findFirst({
      where: { number: parseInt(tableNumber) },
    });

    if (!table) {
      table = await this.prisma.table.create({
        data: {
          number: parseInt(tableNumber),
          capacity: 4,
          isActive: true,
          qrSecret: CryptoUtil.generateToken(32),
          restaurantName,
          restaurantImage,
        },
      });
    } else {
      // Update restaurant info if table exists
      table = await this.prisma.table.update({
        where: { id: table.id },
        data: {
          restaurantName,
          restaurantImage,
        },
      });
    }

    // Create bill
    const bill = await this.prisma.bill.create({
      data: {
        tableId: table.id,
        subtotal,
        taxRate: tax / subtotal, // Calculate tax rate
        taxAmount: tax,
        serviceCharge,
        grandTotal,
        status: 'OPEN',
        currency: 'EUR',
        items: {
          create: items.map((item) => {
            const itemSubtotal = item.unitPrice * item.quantity;
            const itemTaxRate = tax / subtotal; // Proportional tax
            const itemTaxAmount = itemSubtotal * itemTaxRate;
            const itemTotal = itemSubtotal + itemTaxAmount;
            
            return {
              name: item.name,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              subtotal: itemSubtotal,
              taxRate: itemTaxRate,
              taxAmount: itemTaxAmount,
              total: itemTotal,
              remainingQuantity: item.quantity,
              currency: 'EUR',
            };
          }),
        },
      },
      include: {
        items: true,
      },
    });

    this.logger.log('Test bill created', { billId: bill.id, tableNumber });

    return {
      id: bill.id,
      tableNumber: table.number,
      tableId: table.id,
      restaurantName,
      restaurantImage,
      subtotal: bill.subtotal.toString(),
      tax: bill.taxAmount.toString(),
      serviceCharge: bill.serviceCharge.toString(),
      grandTotal: bill.grandTotal.toString(),
      items: bill.items.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice.toString(),
        total: item.total.toString(),
      })),
    };
  }

  @Post('qr/generate')
  @ApiOperation({ summary: 'Generate QR token for a table' })
  @ApiResponse({ status: 201, description: 'QR token generated' })
  async generateQr(@Body() dto: GenerateQrDto) {
    const { tableId } = dto;

    // Verify table exists
    const table = await this.prisma.table.findUnique({
      where: { id: tableId },
    });

    if (!table) {
      throw new Error('Table not found');
    }

    // Generate QR token (expiration handled by config)
    const qrToken = this.qrService.generateQrToken(tableId);
    const expiresInMinutes = dto.expiresInMinutes || 60;
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

    this.logger.log('QR token generated', { tableId });

    return {
      qrToken,
      tableId,
      qrCodeUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/pay/${qrToken}`,
      expiresAt: expiresAt.toISOString(),
    };
  }

  @Get('bills/:id')
  @ApiOperation({ summary: 'Get bill details' })
  async getBill(@Param('id') id: string) {
    const bill = await this.prisma.bill.findUnique({
      where: { id },
      include: {
        items: true,
        table: true,
      },
    });

    if (!bill) {
      throw new Error('Bill not found');
    }

    return {
      id: bill.id,
      tableNumber: bill.table.number,
      status: bill.status,
      subtotal: bill.subtotal.toString(),
      tax: bill.taxAmount.toString(),
      serviceCharge: bill.serviceCharge.toString(),
      grandTotal: bill.grandTotal.toString(),
      items: bill.items.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice.toString(),
        total: item.total.toString(),
      })),
    };
  }
}
