# Mock Payment Test Guide

## Overview
The mock payment testing environment allows you to test the complete payment flow without integrating with a real payment provider.

## How It Works

### Payment Flow
1. User scans QR code and views bill
2. User selects payment option (Full, Split Equally, Custom Amount, or Selected Items)
3. User confirms payment
4. **Redirected to Mock Payment Page** (instead of real payment provider)
5. User can test SUCCESS or FAILURE scenarios
6. User sees Payment Result page
7. Auto-redirect to home (on success) or retry option (on failure)

### Mock Payment Page Features
- Displays payment amount and transaction ID
- Two test buttons:
  - ✅ **Payment Success (Test)** - Simulates successful payment
  - ❌ **Payment Failed (Test)** - Simulates failed payment
- Cancel button to go back
- 2-second processing simulation
- Full Turkish/English language support

### Payment Result Page Features
- Success: Green checkmark, auto-redirect in 5 seconds
- Failure: Red X, retry button
- Pending: Yellow clock icon
- Shows amount and transaction ID
- Language-aware messages

## Testing Steps

### 1. Start Backend
```bash
cd qr-payment-backend
npm run start:dev
```

### 2. Start Frontend
```bash
cd qr-payment-frontend
npm run dev
```

### 3. Create Test Bill
```bash
./create-test-bill.sh
```

This will output a QR token like: `qr_abc123...`

### 4. Open Payment URL
```
http://localhost:5173/pay/qr_abc123...
```

### 5. Test Payment Scenarios

#### Test Full Payment
1. Click "Kalan Tutarı Öde" (Pay Remaining)
2. You'll be redirected to mock payment page
3. Click "Ödeme Başarılı (Test)" to test success
4. See success result page
5. Auto-redirect to home in 5 seconds

#### Test Split Equally
1. Click "Hesabı Böl" (Split Bill)
2. Click "Eşit Böl" (Divide Equally)
3. Select number of people (e.g., 3)
4. Click "Ödemeye Geç"
5. On mock payment page, click "Ödeme Başarısız (Test)" to test failure
6. See failure result page
7. Click "Tekrar Dene" to retry

#### Test Custom Amount
1. Click "Hesabı Böl" → "Özel Tutar" (Custom Amount)
2. Enter amount using keypad or percentage buttons
3. Click "Ödemeye Geç"
4. Test either success or failure scenario

#### Test Selected Items
1. Click "Hesabı Böl" → "Ürün Seç" (Select Items)
2. Use +/- buttons to select items
3. Click "Ödemeye Geç"
4. Test payment scenarios

### 6. Test Language Switching
- Click TR/EN button in top-right corner
- All text should change instantly
- Mock payment page and result page should also switch languages

## URL Structure

### Clean Bill URL (SEO-friendly)
```
http://localhost:5173/pay/{qrToken}
```

### Mock Payment URL
```
http://localhost:5173/mock-payment?amount=100.50&paymentId=uuid&sessionToken=token
```

### Payment Result URL
```
http://localhost:5173/payment-result?status=success&amount=100.50&paymentId=uuid
```

## Expected Behavior

### Success Flow
1. Mock payment page → Click success button
2. 2-second processing animation
3. Redirect to result page with green checkmark
4. "Ödemeniz başarıyla tamamlandı" message
5. 5-second countdown
6. Auto-redirect to home page

### Failure Flow
1. Mock payment page → Click failure button
2. 2-second processing animation
3. Redirect to result page with red X
4. "Ödemeniz işlenirken bir hata oluştu" message
5. "Tekrar Dene" button to go back
6. "Ana Sayfaya Dön" button to go home

## Notes

- This is a **test environment only**
- No real payment processing occurs
- No integration with payment providers needed
- Perfect for frontend development and testing
- Can test all payment types without backend payment provider setup

## Next Steps

When ready for production:
1. Integrate real payment provider (Iyzico, PayTR, etc.)
2. Replace mock payment redirect with provider's redirect URL
3. Implement webhook handlers for payment status updates
4. Add proper error handling for provider failures
5. Test with real payment provider sandbox environment
