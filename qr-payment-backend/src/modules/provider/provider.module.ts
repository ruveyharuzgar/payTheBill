import { Module } from '@nestjs/common';
import { MockPaymentProvider } from './implementations/mock-provider.service';
import { IPaymentProvider } from './interfaces/payment-provider.interface';

@Module({
  providers: [
    {
      provide: 'IPaymentProvider',
      useClass: MockPaymentProvider,
    },
    MockPaymentProvider,
  ],
  exports: ['IPaymentProvider', MockPaymentProvider],
})
export class ProviderModule {}
