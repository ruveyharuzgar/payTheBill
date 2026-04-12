import { Module } from '@nestjs/common';
import { PaymentController } from './controllers/payment.controller';
import { PaymentQuoteController } from './controllers/payment-quote.controller';
import { PaymentService } from './services/payment.service';
import { PaymentOrchestratorService } from './services/payment-orchestrator.service';
import { PaymentValidatorService } from './services/payment-validator.service';
import { IdempotencyService } from './services/idempotency.service';
import { PaymentRepository } from './repositories/payment.repository';
import { PaymentAllocationRepository } from './repositories/payment-allocation.repository';
import { FullPaymentStrategy } from './domain/payment-types/full-payment.strategy';
import { RemainingBalanceStrategy } from './domain/payment-types/remaining-balance.strategy';
import { SessionModule } from '../session/session.module';
import { ProviderModule } from '../provider/provider.module';
import { BillModule } from '../bill/bill.module';

@Module({
  imports: [SessionModule, ProviderModule, BillModule],
  controllers: [PaymentController, PaymentQuoteController],
  providers: [
    PaymentService,
    PaymentOrchestratorService,
    PaymentValidatorService,
    IdempotencyService,
    PaymentRepository,
    PaymentAllocationRepository,
    FullPaymentStrategy,
    RemainingBalanceStrategy,
  ],
  exports: [PaymentService],
})
export class PaymentModule {}
