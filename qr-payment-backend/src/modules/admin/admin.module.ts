import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { DatabaseModule } from '../../database/database.module';
import { QrModule } from '../qr/qr.module';

@Module({
  imports: [DatabaseModule, QrModule],
  controllers: [AdminController],
})
export class AdminModule {}
