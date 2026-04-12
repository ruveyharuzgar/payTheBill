import axios from 'axios';
import type { Bill, Session, PaymentRequest } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const qrApi = {
  // Scan QR and create session
  scanQR: async (qrToken: string): Promise<Session> => {
    const response = await api.post('/public/qr/validate', { token: qrToken });
    return {
      id: response.data.sessionId,
      token: response.data.sessionToken,
      billId: response.data.bill.id,
      expiresAt: response.data.expiresAt,
    };
  },

  // Get bill details
  getBill: async (sessionToken: string, billId: string): Promise<Bill> => {
    const response = await api.get(`/public/bills/${billId}`, {
      headers: { 'X-Session-Token': sessionToken },
    });
    
    return {
      id: response.data.id,
      tableNumber: response.data.tableNumber.toString(),
      restaurantName: response.data.restaurantName || 'Restaurant',
      restaurantImage: response.data.restaurantImage || '',
      items: response.data.items.map((item: any) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unitPrice: parseFloat(item.unitPrice),
        totalPrice: parseFloat(item.total),
        category: item.category,
      })),
      subtotal: parseFloat(response.data.subtotal),
      tax: parseFloat(response.data.taxAmount),
      serviceCharge: parseFloat(response.data.serviceCharge),
      discount: 0,
      grandTotal: parseFloat(response.data.grandTotal),
      remainingBalance: parseFloat(response.data.remainingBalance),
      status: response.data.status,
    };
  },

  // Initiate payment
  initiatePayment: async (paymentRequest: PaymentRequest) => {
    // Backend only supports FULL and REMAINING types
    // Map all partial payments to REMAINING
    const backendType = paymentRequest.paymentType === 'FULL' ? 'FULL' : 'REMAINING';
    
    const response = await api.post(
      '/public/payments/initiate',
      {
        billId: paymentRequest.billId,
        type: backendType,
        amount: paymentRequest.amount.toFixed(2),
        cardToken: 'mock-card-token-4242', // Mock token for testing
      },
      {
        headers: {
          'X-Session-Token': paymentRequest.sessionToken,
          'X-Idempotency-Key': paymentRequest.idempotencyKey,
        },
      }
    );
    return response.data;
  },

  // Check payment status
  checkPaymentStatus: async (paymentId: string, sessionToken: string) => {
    const response = await api.get(`/payments/${paymentId}/status`, {
      headers: { 'X-Session-Token': sessionToken },
    });
    return response.data;
  },
};
