/**
 * Database seed script
 * Creates sample data for development and testing
 */

import { PrismaClient } from '@prisma/client';
import { Decimal } from 'decimal.js';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('Starting database seed...');

  // Create tables
  const table1 = await prisma.table.create({
    data: {
      number: 1,
      name: 'Table 1',
      capacity: 4,
      isActive: true,
      qrSecret: crypto.randomBytes(32).toString('hex'),
    },
  });

  const table2 = await prisma.table.create({
    data: {
      number: 2,
      name: 'Table 2',
      capacity: 6,
      isActive: true,
      qrSecret: crypto.randomBytes(32).toString('hex'),
    },
  });

  const table3 = await prisma.table.create({
    data: {
      number: 3,
      name: 'Table 3',
      capacity: 2,
      isActive: true,
      qrSecret: crypto.randomBytes(32).toString('hex'),
    },
  });

  console.log('Created tables:', { table1: table1.number, table2: table2.number, table3: table3.number });

  // Create bill for table 1
  const bill1 = await prisma.bill.create({
    data: {
      tableId: table1.id,
      status: 'OPEN',
      subtotal: new Decimal('450.00'),
      taxRate: new Decimal('0.0900'),
      taxAmount: new Decimal('40.50'),
      serviceCharge: new Decimal('0.00'),
      grandTotal: new Decimal('490.50'),
      currency: 'TRY',
    },
  });

  // Create items for bill 1
  await prisma.billItem.createMany({
    data: [
      {
        billId: bill1.id,
        name: 'Izgara Köfte',
        quantity: 2,
        unitPrice: new Decimal('120.00'),
        subtotal: new Decimal('240.00'),
        taxRate: new Decimal('0.0900'),
        taxAmount: new Decimal('21.60'),
        total: new Decimal('261.60'),
        currency: 'TRY',
        paidQuantity: 0,
        remainingQuantity: 2,
      },
      {
        billId: bill1.id,
        name: 'Çoban Salata',
        quantity: 1,
        unitPrice: new Decimal('65.00'),
        subtotal: new Decimal('65.00'),
        taxRate: new Decimal('0.0900'),
        taxAmount: new Decimal('5.85'),
        total: new Decimal('70.85'),
        currency: 'TRY',
        paidQuantity: 0,
        remainingQuantity: 1,
      },
      {
        billId: bill1.id,
        name: 'Ayran',
        quantity: 3,
        unitPrice: new Decimal('25.00'),
        subtotal: new Decimal('75.00'),
        taxRate: new Decimal('0.0900'),
        taxAmount: new Decimal('6.75'),
        total: new Decimal('81.75'),
        currency: 'TRY',
        paidQuantity: 0,
        remainingQuantity: 3,
      },
      {
        billId: bill1.id,
        name: 'Baklava',
        quantity: 2,
        unitPrice: new Decimal('85.00'),
        subtotal: new Decimal('170.00'),
        taxRate: new Decimal('0.0900'),
        taxAmount: new Decimal('15.30'),
        total: new Decimal('185.30'),
        currency: 'TRY',
        paidQuantity: 0,
        remainingQuantity: 2,
      },
    ],
  });

  console.log('Created bill 1 with 4 items');

  // Create bill for table 2
  const bill2 = await prisma.bill.create({
    data: {
      tableId: table2.id,
      status: 'OPEN',
      subtotal: new Decimal('850.00'),
      taxRate: new Decimal('0.0900'),
      taxAmount: new Decimal('76.50'),
      serviceCharge: new Decimal('0.00'),
      grandTotal: new Decimal('926.50'),
      currency: 'TRY',
    },
  });

  // Create items for bill 2
  await prisma.billItem.createMany({
    data: [
      {
        billId: bill2.id,
        name: 'Karışık Izgara',
        quantity: 3,
        unitPrice: new Decimal('180.00'),
        subtotal: new Decimal('540.00'),
        taxRate: new Decimal('0.0900'),
        taxAmount: new Decimal('48.60'),
        total: new Decimal('588.60'),
        currency: 'TRY',
        paidQuantity: 0,
        remainingQuantity: 3,
      },
      {
        billId: bill2.id,
        name: 'Mevsim Salata',
        quantity: 2,
        unitPrice: new Decimal('55.00'),
        subtotal: new Decimal('110.00'),
        taxRate: new Decimal('0.0900'),
        taxAmount: new Decimal('9.90'),
        total: new Decimal('119.90'),
        currency: 'TRY',
        paidQuantity: 0,
        remainingQuantity: 2,
      },
      {
        billId: bill2.id,
        name: 'Coca Cola',
        quantity: 4,
        unitPrice: new Decimal('30.00'),
        subtotal: new Decimal('120.00'),
        taxRate: new Decimal('0.0900'),
        taxAmount: new Decimal('10.80'),
        total: new Decimal('130.80'),
        currency: 'TRY',
        paidQuantity: 0,
        remainingQuantity: 4,
      },
      {
        billId: bill2.id,
        name: 'Künefe',
        quantity: 2,
        unitPrice: new Decimal('90.00'),
        subtotal: new Decimal('180.00'),
        taxRate: new Decimal('0.0900'),
        taxAmount: new Decimal('16.20'),
        total: new Decimal('196.20'),
        currency: 'TRY',
        paidQuantity: 0,
        remainingQuantity: 2,
      },
    ],
  });

  console.log('Created bill 2 with 4 items');

  // Create partially paid bill for table 3
  const bill3 = await prisma.bill.create({
    data: {
      tableId: table3.id,
      status: 'PARTIALLY_PAID',
      subtotal: new Decimal('200.00'),
      taxRate: new Decimal('0.0900'),
      taxAmount: new Decimal('18.00'),
      serviceCharge: new Decimal('0.00'),
      grandTotal: new Decimal('218.00'),
      currency: 'TRY',
    },
  });

  await prisma.billItem.createMany({
    data: [
      {
        billId: bill3.id,
        name: 'Lahmacun',
        quantity: 4,
        unitPrice: new Decimal('50.00'),
        subtotal: new Decimal('200.00'),
        taxRate: new Decimal('0.0900'),
        taxAmount: new Decimal('18.00'),
        total: new Decimal('218.00'),
        currency: 'TRY',
        paidQuantity: 2, // 2 already paid
        remainingQuantity: 2,
      },
    ],
  });

  console.log('Created bill 3 (partially paid) with 1 item');

  console.log('Database seed completed successfully!');
  console.log('\nSample data:');
  console.log(`- Table 1 (${table1.number}): Bill ${bill1.id} - ${bill1.grandTotal} TRY`);
  console.log(`- Table 2 (${table2.number}): Bill ${bill2.id} - ${bill2.grandTotal} TRY`);
  console.log(`- Table 3 (${table3.number}): Bill ${bill3.id} - ${bill3.grandTotal} TRY (partially paid)`);
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
