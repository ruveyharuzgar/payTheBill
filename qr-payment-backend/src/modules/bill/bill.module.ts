import { Module } from '@nestjs/common';
import { BillController } from './bill.controller';
import { BillService } from './bill.service';
import { BillRepository } from './bill.repository';
import { SessionModule } from '../session/session.module';

@Module({
  imports: [SessionModule],
  controllers: [BillController],
  providers: [BillService, BillRepository],
  exports: [BillService, BillRepository],
})
export class BillModule {}
