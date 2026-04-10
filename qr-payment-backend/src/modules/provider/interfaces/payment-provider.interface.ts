/**
 * Payment Provider Interface
 * Abstraction for payment gateway integration
 */

export interface PaymentRequest {
  amount: string;
  currency: string;
  cardToken: string;
  billId: string;
  paymentId: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentResponse {
  success: boolean;
  status: 'SUCCESS' | 'FAILED' | 'REQUIRES_ACTION' | 'PENDING';
  transactionId?: string;
  errorCode?: string;
  errorMessage?: string;
  redirectUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface IPaymentProvider {
  /**
   * Process payment through provider
   */
  processPayment(request: PaymentRequest): Promise<PaymentResponse>;

  /**
   * Get payment status from provider
   */
  getPaymentStatus(transactionId: string): Promise<PaymentResponse>;

  /**
   * Cancel payment
   */
  cancelPayment(transactionId: string): Promise<void>;

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(signature: string, payload: string): boolean;
}
