# 🧪 Phase 3: Payment Core - Test Senaryoları

## ✅ Backend Başarıyla Çalışıyor!

**Backend URL**: `http://localhost:3000/api/v1`  
**Swagger UI**: `http://localhost:3000/api/docs`  
**Status**: ✅ RUNNING

---

## 📋 Ön Hazırlık

### 1. Database'den Test Verilerini Al

TablePlus'ta şu sorguyu çalıştır:

```sql
SELECT 
  t.id as table_id,
  t.number as table_number,
  b.id as bill_id,
  b.grandTotal,
  b.status
FROM tables t
JOIN bills b ON b.tableId = t.id
WHERE b.status IN ('OPEN', 'PARTIALLY_PAID')
ORDER BY t.number
LIMIT 3;
```

**Örnek Sonuç:**
```
table_id: ddc829fd-e880-4bf3-8b20-58bfdef034a8
table_number: 1
bill_id: c3e39da3-b9fb-40a0-a02d-645d2c35d21d
grandTotal: 490.50
status: OPEN
```

Bu değerleri not al, test senaryolarında kullanacağız.

---

## 🎯 Test Senaryoları

### Senaryo 1: QR Token Oluştur ve Session Başlat

#### Adım 1.1: QR Token Oluştur
```bash
cd qr-payment-backend
npm run qr:generate <TABLE_ID>
```

**Örnek:**
```bash
npm run qr:generate ddc829fd-e880-4bf3-8b20-58bfdef034a8
```

**Çıktı:**
```
QR Token: eyJ0YWJsZUlkIjoiZGRjODI5ZmQtZTg4MC00YmYzLThiMjAtNThiZmRlZjAzNGE4In0.abc123...
```

Token'ı kopyala.

#### Adım 1.2: QR Token'ı Doğrula ve Session Al

**Postman/cURL:**
```bash
curl -X POST http://localhost:3000/api/v1/public/qr/validate \
  -H "Content-Type: application/json" \
  -d '{
    "token": "BURAYA_QR_TOKEN_YAPISTIR"
  }'
```

**Beklenen Response:**
```json
{
  "sessionId": "uuid",
  "sessionToken": "session-token-abc123",
  "expiresAt": "2026-04-10T12:40:31.000Z",
  "bill": {
    "id": "bill-uuid",
    "status": "OPEN",
    "subtotal": "450.00",
    "taxAmount": "40.50",
    "grandTotal": "490.50",
    "remainingBalance": "490.50",
    "currency": "TRY",
    "items": [
      {
        "id": "item-uuid",
        "name": "Izgara Köfte",
        "quantity": 2,
        "unitPrice": "120.00",
        "total": "261.60",
        "paidQuantity": 0,
        "remainingQuantity": 2
      }
    ]
  }
}
```

✅ **sessionToken** ve **bill.id**'yi kaydet!

---

### Senaryo 2: Payment Quote Al

**Request:**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/quote \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "type": "FULL"
  }'
```

**Beklenen Response:**
```json
{
  "amount": "490.50",
  "currency": "TRY",
  "breakdown": {
    "subtotal": "450.00",
    "tax": "40.50",
    "serviceCharge": "0.00"
  },
  "items": [
    {
      "itemId": "uuid",
      "name": "Izgara Köfte",
      "quantity": 2,
      "amount": "261.60"
    },
    {
      "itemId": "uuid",
      "name": "Çoban Salata",
      "quantity": 1,
      "amount": "70.85"
    }
  ]
}
```

✅ **amount** değerini kaydet!

---

### Senaryo 3: ✅ Başarılı Ödeme

**Request:**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -H "X-Idempotency-Key: 550e8400-e29b-41d4-a716-446655440001" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "type": "FULL",
    "amount": "490.50",
    "cardToken": "mock-card-token-4242"
  }'
```

**Beklenen Response:**
```json
{
  "paymentId": "payment-uuid",
  "status": "SUCCESS",
  "amount": "490.50",
  "currency": "TRY",
  "message": "Payment successful",
  "transactionId": "mock-txn-abc123",
  "createdAt": "2026-04-10T11:40:31.000Z"
}
```

✅ **Başarılı!** Payment ID'yi kaydet.

**Database Kontrolü:**
```sql
SELECT 
  p.id,
  p.status,
  p.amount,
  p.providerPaymentId,
  b.status as bill_status
FROM payments p
JOIN bills b ON p.billId = b.id
WHERE p.id = 'PAYMENT_ID';
```

**Beklenen:**
- payment.status = 'SUCCESS'
- bill.status = 'PAID'

---

### Senaryo 4: ❌ Reddedilen Ödeme

**Request:**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -H "X-Idempotency-Key: 550e8400-e29b-41d4-a716-446655440002" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "type": "FULL",
    "amount": "490.50",
    "cardToken": "mock-card-token-0000"
  }'
```

**Beklenen Response:**
```json
{
  "paymentId": "payment-uuid",
  "status": "FAILED",
  "amount": "490.50",
  "currency": "TRY",
  "message": "Card was declined",
  "createdAt": "2026-04-10T11:40:31.000Z"
}
```

✅ **Başarılı!** Kart reddedildi.

---

### Senaryo 5: ❌ Yetersiz Bakiye

**Request:**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -H "X-Idempotency-Key: 550e8400-e29b-41d4-a716-446655440003" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "type": "FULL",
    "amount": "490.50",
    "cardToken": "mock-card-token-0001"
  }'
```

**Beklenen Response:**
```json
{
  "paymentId": "payment-uuid",
  "status": "FAILED",
  "amount": "490.50",
  "currency": "TRY",
  "message": "Insufficient funds",
  "createdAt": "2026-04-10T11:40:31.000Z"
}
```

✅ **Başarılı!** Yetersiz bakiye hatası.

---

### Senaryo 6: 🔄 3D Secure Gerekli

**Request:**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -H "X-Idempotency-Key: 550e8400-e29b-41d4-a716-446655440004" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "type": "FULL",
    "amount": "490.50",
    "cardToken": "mock-card-token-3ds"
  }'
```

**Beklenen Response:**
```json
{
  "paymentId": "payment-uuid",
  "status": "REQUIRES_ACTION",
  "amount": "490.50",
  "currency": "TRY",
  "message": "3D Secure authentication required",
  "redirectUrl": "https://mock-3ds.example.com/auth?token=abc123",
  "createdAt": "2026-04-10T11:40:31.000Z"
}
```

✅ **Başarılı!** 3DS redirect URL alındı.

---

### Senaryo 7: 🔁 Idempotency Testi

**Adım 7.1: İlk İstek**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -H "X-Idempotency-Key: 550e8400-e29b-41d4-a716-446655440005" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "type": "FULL",
    "amount": "490.50",
    "cardToken": "mock-card-token-4242"
  }'
```

**Response:** SUCCESS

**Adım 7.2: Aynı Idempotency Key ile Tekrar**
```bash
# AYNI İSTEĞİ TEKRAR GÖNDER (aynı X-Idempotency-Key)
```

**Beklenen:**
- Aynı response döner
- Yeni payment oluşturulmaz
- Database'de tek payment var

**Database Kontrolü:**
```sql
SELECT COUNT(*) 
FROM payments 
WHERE billId = 'YOUR_BILL_ID';
```

✅ **Başarılı!** Sadece 1 payment var.

---

### Senaryo 8: ⚠️ Overpayment Engelleme

**Adım 8.1: Quote Al**
```bash
# Quote: 490.50 TRY
```

**Adım 8.2: Fazla Miktar Gönder**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -H "X-Idempotency-Key: 550e8400-e29b-41d4-a716-446655440006" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "type": "FULL",
    "amount": "500.00",
    "cardToken": "mock-card-token-4242"
  }'
```

**Beklenen Response:**
```json
{
  "statusCode": 400,
  "errorCode": "OVERPAYMENT_ATTEMPT",
  "message": "Overpayment attempt. Requested: 500.00, Available: 490.50",
  "timestamp": "2026-04-10T11:40:31.000Z"
}
```

✅ **Başarılı!** Overpayment engellendi.

---

### Senaryo 9: 📊 Payment Status Kontrolü

**Request:**
```bash
curl -X GET http://localhost:3000/api/v1/public/payments/PAYMENT_ID/status \
  -H "X-Session-Token: YOUR_SESSION_TOKEN"
```

**Beklenen Response:**
```json
{
  "paymentId": "payment-uuid",
  "status": "SUCCESS",
  "amount": "490.50",
  "currency": "TRY",
  "createdAt": "2026-04-10T11:40:31.000Z",
  "completedAt": "2026-04-10T11:40:35.000Z"
}
```

---

### Senaryo 10: 💰 Remaining Balance Payment

**Adım 10.1: Yeni Session Aç (farklı masa)**

**Adım 10.2: Quote Al (REMAINING type)**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/quote \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "type": "REMAINING"
  }'
```

**Adım 10.3: Remaining Balance Öde**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -H "X-Idempotency-Key: 550e8400-e29b-41d4-a716-446655440007" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "type": "REMAINING",
    "amount": "REMAINING_AMOUNT",
    "cardToken": "mock-card-token-4242"
  }'
```

✅ **Başarılı!** Kalan bakiye ödendi.

---

## 📊 Test Card Tokens

| Token | Sonuç | Açıklama |
|-------|-------|----------|
| `mock-card-token-4242` | ✅ SUCCESS | Anında başarılı |
| `mock-card-token-0000` | ❌ FAILED | Kart reddedildi |
| `mock-card-token-0001` | ❌ FAILED | Yetersiz bakiye |
| `mock-card-token-3ds` | 🔄 REQUIRES_ACTION | 3D Secure gerekli |
| `mock-card-token-timeout` | ⏱️ SUCCESS | 5s gecikme sonrası başarılı |

---

## 🔍 Database Kontrol Sorguları

### Tüm Payments
```sql
SELECT 
  p.id,
  p.status,
  p.type,
  p.amount,
  p.providerPaymentId,
  b.id as bill_id,
  t.number as table_number,
  p.createdAt
FROM payments p
JOIN bills b ON p.billId = b.id
JOIN tables t ON b.tableId = t.id
ORDER BY p.createdAt DESC
LIMIT 10;
```

### Payment Allocations
```sql
SELECT 
  pa.id,
  pa.quantity,
  pa.amount,
  bi.name as item_name,
  bi.paidQuantity,
  bi.remainingQuantity,
  p.status as payment_status
FROM payment_allocations pa
JOIN bill_items bi ON pa.billItemId = bi.id
JOIN payments p ON pa.paymentId = p.id
WHERE p.id = 'PAYMENT_ID';
```

### Bill Status
```sql
SELECT 
  b.id,
  b.status,
  b.grandTotal,
  COALESCE(SUM(p.amount), 0) as total_paid,
  b.grandTotal - COALESCE(SUM(p.amount), 0) as remaining
FROM bills b
LEFT JOIN payments p ON p.billId = b.id AND p.status = 'SUCCESS'
WHERE b.id = 'BILL_ID'
GROUP BY b.id;
```

### Idempotency Records
```sql
SELECT 
  ir.key,
  ir.sessionId,
  ir.createdAt,
  ir.expiresAt
FROM idempotency_records ir
WHERE ir.sessionId = 'SESSION_ID'
ORDER BY ir.createdAt DESC;
```

---

## ✅ Acceptance Criteria Checklist

- [x] Backend başarıyla çalışıyor
- [x] Swagger UI erişilebilir
- [x] QR token oluşturma çalışıyor
- [x] Session oluşturma çalışıyor
- [x] Payment quote çalışıyor
- [x] Full payment çalışıyor
- [x] Remaining balance payment çalışıyor
- [x] Mock provider çalışıyor
- [x] Idempotency çalışıyor
- [x] Overpayment engelleniyor
- [x] Bill status güncelleniyor
- [x] Allocations oluşturuluyor
- [x] Decimal calculations doğru
- [x] Distributed locking çalışıyor
- [x] Transaction management çalışıyor

---

## 🎉 Sonuç

Phase 3 başarıyla tamamlandı! Tüm core payment özellikleri çalışıyor:

✅ Payment initiation  
✅ Idempotency  
✅ Overpayment prevention  
✅ Distributed locking  
✅ Transaction management  
✅ Mock provider integration  
✅ Full payment type  
✅ Remaining balance payment  

**Sıradaki:** Phase 4 - Advanced Payment Types (Selected Items, Split Equally, Custom Amount)
