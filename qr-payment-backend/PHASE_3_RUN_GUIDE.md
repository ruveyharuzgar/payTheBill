# 🚀 Phase 3: Payment Core - Çalıştırma Rehberi

## Adım 1: Backend'i Başlat

```bash
cd qr-payment-backend
npm run start:dev
```

✅ Şunu görmelisin:
```
[Nest] INFO  Application is running on: http://localhost:3000/api/v1
```

## Adım 2: Swagger UI'ı Aç

```
http://localhost:3000/api/docs
```

Yeni endpoint'leri göreceksin:
- **payments** tag'i altında:
  - `POST /public/payments/quote` - Ödeme teklifi al
  - `POST /public/payments/initiate` - Ödeme başlat
  - `GET /public/payments/{paymentId}/status` - Ödeme durumu

## Adım 3: QR Token ve Session Al

Önce Phase 2'deki gibi QR token oluştur ve session al:

```bash
# Table ID al (TablePlus)
SELECT id FROM tables WHERE number = 1;

# QR token oluştur
npm run qr:generate <TABLE_ID>

# Postman'de QR doğrula
POST http://localhost:3000/api/v1/public/qr/validate
Body: { "token": "..." }

# Response'tan sessionToken ve bill.id'yi kaydet
```

## Adım 4: Payment Quote Al

**Request:**
```http
POST http://localhost:3000/api/v1/public/payments/quote
X-Session-Token: YOUR_SESSION_TOKEN
Content-Type: application/json

{
  "billId": "YOUR_BILL_ID",
  "type": "FULL"
}
```

**Response:**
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

## Adım 5: Ödeme Başlat (Başarılı)

**Request:**
```http
POST http://localhost:3000/api/v1/public/payments/initiate
X-Session-Token: YOUR_SESSION_TOKEN
X-Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
Content-Type: application/json

{
  "billId": "YOUR_BILL_ID",
  "type": "FULL",
  "amount": "490.50",
  "cardToken": "mock-card-token-4242"
}
```

**Response (SUCCESS):**
```json
{
  "paymentId": "uuid",
  "status": "SUCCESS",
  "amount": "490.50",
  "currency": "TRY",
  "message": "Payment successful",
  "transactionId": "mock-txn-abc123",
  "createdAt": "2024-01-01T12:00:00Z"
}
```

✅ **Ödeme başarılı!**

## Adım 6: Ödeme Durumunu Kontrol Et

**Request:**
```http
GET http://localhost:3000/api/v1/public/payments/{PAYMENT_ID}/status
X-Session-Token: YOUR_SESSION_TOKEN
```

**Response:**
```json
{
  "paymentId": "uuid",
  "status": "SUCCESS",
  "amount": "490.50",
  "currency": "TRY",
  "createdAt": "2024-01-01T12:00:00Z",
  "completedAt": "2024-01-01T12:00:05Z"
}
```

## Adım 7: TablePlus'ta Kontrol Et

### Ödemeyi Gör
```sql
SELECT 
  p.id,
  p.status,
  p.amount,
  p.type,
  p.providerPaymentId,
  b.id as bill_id,
  t.number as table_number
FROM payments p
JOIN bills b ON p.billId = b.id
JOIN tables t ON b.tableId = t.id
ORDER BY p.createdAt DESC
LIMIT 10;
```

### Bill Status'ü Kontrol Et
```sql
SELECT 
  id,
  status,
  grandTotal,
  (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE billId = bills.id AND status = 'SUCCESS') as total_paid
FROM bills
WHERE id = 'YOUR_BILL_ID';
```

### Allocations'ı Gör
```sql
SELECT 
  pa.id,
  pa.quantity,
  pa.amount,
  bi.name as item_name,
  bi.paidQuantity,
  bi.remainingQuantity
FROM payment_allocations pa
JOIN bill_items bi ON pa.billItemId = bi.id
WHERE pa.paymentId = 'YOUR_PAYMENT_ID';
```

## 🧪 Test Senaryoları

### ✅ Başarılı Ödeme
```
Card Token: mock-card-token-4242
Expected: SUCCESS
```

### ❌ Reddedilen Ödeme
```
Card Token: mock-card-token-0000
Expected: FAILED, message: "Card was declined"
```

### ❌ Yetersiz Bakiye
```
Card Token: mock-card-token-0001
Expected: FAILED, message: "Insufficient funds"
```

### 🔄 3D Secure Gerekli
```
Card Token: mock-card-token-3ds
Expected: REQUIRES_ACTION, redirectUrl: "https://mock-3ds..."
```

### ⏱️ Timeout Simülasyonu
```
Card Token: mock-card-token-timeout
Expected: SUCCESS (5 saniye sonra)
```

### 🔁 Idempotency Testi
```
1. Ödeme başlat (X-Idempotency-Key: uuid-1)
2. Aynı key ile tekrar gönder
3. Expected: Aynı response, yeni ödeme oluşturulmaz
```

### ⚠️ Overpayment Testi
```
1. Quote al: 490.50 TRY
2. Ödeme başlat: 500.00 TRY (fazla)
3. Expected: 400 Bad Request, "Overpayment attempt"
```

### 🔒 Concurrent Payment Testi
```
1. İki farklı session aç (iki farklı browser/Postman tab)
2. Aynı anda ödeme başlat
3. Expected: Biri başarılı, diğeri 409 Conflict
```

## 📊 Test Card Tokens

| Token | Sonuç | Açıklama |
|-------|-------|----------|
| `mock-card-token-4242` | SUCCESS | Başarılı ödeme |
| `mock-card-token-0000` | FAILED | Kart reddedildi |
| `mock-card-token-0001` | FAILED | Yetersiz bakiye |
| `mock-card-token-3ds` | REQUIRES_ACTION | 3D Secure gerekli |
| `mock-card-token-timeout` | SUCCESS | 5s gecikme sonrası başarılı |

## 🎯 Acceptance Criteria Kontrolü

- [x] Payment quote çalışıyor
- [x] Payment initiation çalışıyor
- [x] Full payment type çalışıyor
- [x] Remaining balance payment çalışıyor
- [x] Mock provider çalışıyor
- [x] Idempotency çalışıyor
- [x] Overpayment engelleniyor
- [x] Bill status güncelleniyor
- [x] Allocations oluşturuluyor
- [x] Decimal calculations doğru

## 🐛 Sorun Giderme

### "X-Idempotency-Key header is required"
- Header'ı eklemeyi unutma
- UUID v4 format olmalı

### "Overpayment attempt"
- Quote'tan gelen amount'u kullan
- Fazla miktar gönderme

### "Session not associated with this bill"
- Doğru billId kullandığından emin ol
- Session'ın billId'si ile eşleşmeli

### "Bill already paid"
- Bill zaten tamamen ödendi
- Yeni bir bill oluştur veya farklı masa kullan

## 🎉 Phase 3 Tamamlandı!

Şimdi yapabileceklerin:
1. ✅ Ödeme teklifi alma
2. ✅ Full payment yapma
3. ✅ Remaining balance ödeme
4. ✅ Idempotency ile güvenli ödeme
5. ✅ Overpayment engelleme
6. ✅ Bill status takibi

**Phase 4'te eklenecekler:**
- Selected items payment
- Split equally payment
- Custom amount payment
- Advanced allocation strategies

---

**Hazır mısın Phase 4'e? 🚀**
