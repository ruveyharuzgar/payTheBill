export interface BillItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  category?: string;
}

export interface Bill {
  id: string;
  tableNumber: string;
  restaurantName: string;
  restaurantImage?: string;
  items: BillItem[];
  subtotal: number;
  tax: number;
  serviceCharge: number;
  discount: number;
  grandTotal: number;
  remainingBalance: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
}

export interface Session {
  id: string;
  token: string;
  billId: string;
  expiresAt: string;
}

export enum PaymentType {
  FULL = 'FULL',
  SELECTED_ITEMS = 'SELECTED_ITEMS',
  SPLIT_EQUALLY = 'SPLIT_EQUALLY',
  CUSTOM_AMOUNT = 'CUSTOM_AMOUNT'
}

export interface PaymentRequest {
  sessionToken: string;
  billId: string;
  amount: number;
  paymentType: PaymentType;
  selectedItems?: Array<{ itemId: string; quantity: number }>;
  numberOfPeople?: number;
  idempotencyKey: string;
}
