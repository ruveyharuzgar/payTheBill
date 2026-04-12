# QR Payment Backend - Test Rehberi 🧪

## ✅ Backend Çalışıyor!

**API Base URL:** `http://localhost:3000/api/v1`  
**Swagger Docs:** `http://localhost:3000/api/docs`

---

## 📋 Test Senaryoları

### 1️⃣ Health Check (Sistem Sağlık Kontrolü)

Backend'in çalıştığını doğrula:

```bash
curl http://localhost:3000/api/v1/health
```

**Beklenen Sonuç:**
```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up" },
    "redis": { "status": "up" },
    "memory_heap": { "status": "up" }
  }
}
```

---

### 2️⃣ QR Token Validation (QR Kod Doğrulama)

Müşteri QR kodu taradığında ne olur?

**QR Token Oluştur:**
```bash
cd qr-payment-backend
node scripts/generate-qr-token.js 1
```

**API İsteği:**
```bash
curl -X POST http://localhost:3000/api/v1/public/qr/validate \
  -H "Content-Type: application/json" \
  -d '{
    "token": "BURAYA_OLUŞAN_TOKEN_GELECEK"
  }'
```

**Beklenen Sonuç:**
```json
{
  "sessionToken": "sess_abc123...",
  "expiresAt": "2026-04-10T12:40:31.000Z",
  "table": {
    "id": "...",
    "number": 1,
    "name": "Pencere Kenarı"
  },
  "bill": {
    "id": "...",
    "grandTotal": "490.50",
    "currency": "TRY",
    "status": "OPEN"
  }
}
```

**Session Token'ı kaydet!** Sonraki isteklerde kullanacaksın.

---

### 3️⃣ Bill Details (Fatura Detayları)

Müşteri faturasını görüntüler:

```bash
curl -X GET http://localhost:3000/api/v1/public/bills/BILL_ID \
  -H "X-Session-Token: SESSION_TOKEN_BURAYA"
```

**Beklenen Sonuç:**
```json
{
  "id": "...",
  "table": {
    "number": 1,
    "name": "Pencere Kenarı"
  },
  "status": "OPEN",
  "subtotal": "420.00",
  "taxRate": "0.1000",
  "taxAmount": "42.00",
  "serviceCharge": "28.50",
  "grandTotal": "490.50",
  "currency": "TRY",
  "items": [
    {
      "id": "...",
      "name": "Izgara Köfte",
      "quantity": 2,
      "unitPrice": "85.00",
      "totalPrice": "170.00",
      "paidQuantity": 0,
      "remainingQuantity": 2
    },
    {
      "id": "...",
      "name": "Çoban Salata",
      "quantity": 1,
      "unitPrice": "45.00",
      "totalPrice": "45.00",
      "paidQuantity": 0,
      "remainingQuantity": 1
    }
  ],
  "remainingBalance": "490.50",
  "openedAt": "2026-04-10T10:00:00.000Z"
}
```

---

### 4️⃣ Payment Quote (Ödeme Teklifi)

Müşteri ödeme yapmadan önce ne kadar ödeyeceğini görür:

**Senaryo A: Tüm Faturayı Öde**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/quote \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: SESSION_TOKEN" \
  -d '{
    "billId": "BILL_ID",
    "paymentType": "FULL"
  }'
```

**Beklenen Sonuç:**
```json
{
  "paymentType": "FULL",
  "amount": "490.50",
  "currency": "TRY",
  "allocations": [
    {
      "itemId": "...",
      "itemName": "Izgara Köfte",
      "quantity": 2,
      "amount": "170.00"
    },
    {
      "itemId": "...",
      "itemName": "Çoban Salata",
      "quantity": 1,
      "amount": "45.00"
    }
  ],
  "remainingBalance": "0.00"
}
```

**Senaryo B: Seçili Ürünleri Öde**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/quote \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: SESSION_TOKEN" \
  -d '{
    "billId": "BILL_ID",
    "paymentType": "SELECTED_ITEMS",
    "selectedItems": [
      {
        "itemId": "ITEM_ID_1",
        "quantity": 1
      }
    ]
  }'
```

**Senaryo C: Eşit Böl (3 Kişi)**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/quote \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: SESSION_TOKEN" \
  -d '{
    "billId": "BILL_ID",
    "paymentType": "SPLIT_EQUALLY",
    "splitCount": 3
  }'
```

**Beklenen Sonuç:**
```json
{
  "paymentType": "SPLIT_EQUALLY",
  "amount": "163.50",
  "currency": "TRY",
  "splitCount": 3,
  "perPersonAmount": "163.50",
  "remainingBalance": "327.00"
}
```

---

### 5️⃣ Payment Initiation (Ödeme Başlatma)

Müşteri ödemeyi onaylar:

```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: SESSION_TOKEN" \
  -d '{
    "billId": "BILL_ID",
    "paymentType": "FULL",
    "idempotencyKey": "unique-uuid-12345"
  }'
```

**Beklenen Sonuç:**
```json
{
  "paymentId": "...",
  "status": "PENDING",
  "amount": "490.50",
  "currency": "TRY",
  "providerPaymentUrl": "https://mock-provider.com/pay/...",
  "expiresAt": "2026-04-10T12:45:00.000Z"
}
```

---

### 6️⃣ Payment Status (Ödeme Durumu)

Müşteri ödeme durumunu kontrol eder:

```bash
curl -X GET http://localhost:3000/api/v1/public/payments/PAYMENT_ID/status \
  -H "X-Session-Token: SESSION_TOKEN"
```

**Beklenen Sonuç:**
```json
{
  "paymentId": "...",
  "status": "SUCCESS",
  "amount": "490.50",
  "currency": "TRY",
  "bill": {
    "id": "...",
    "status": "PAID",
    "remainingBalance": "0.00"
  },
  "createdAt": "2026-04-10T11:40:00.000Z",
  "completedAt": "2026-04-10T11:41:00.000Z"
}
```

---

## 🎯 Hızlı Test Akışı

### Tam Ödeme Senaryosu

1. **QR Token Oluştur:**
```bash
node scripts/generate-qr-token.js 1
```

2. **QR'ı Doğrula ve Session Al:**
```bash
curl -X POST http://localhost:3000/api/v1/public/qr/validate \
  -H "Content-Type: application/json" \
  -d '{"token": "TOKEN_BURAYA"}'
```

3. **Faturayı Görüntüle:**
```bash
curl http://localhost:3000/api/v1/public/bills/BILL_ID \
  -H "X-Session-Token: SESSION_TOKEN"
```

4. **Ödeme Teklifi Al:**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/quote \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: SESSION_TOKEN" \
  -d '{
    "billId": "BILL_ID",
    "paymentType": "FULL"
  }'
```

5. **Ödemeyi Başlat:**
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: SESSION_TOKEN" \
  -d '{
    "billId": "BILL_ID",
    "paymentType": "FULL",
    "idempotencyKey": "test-'$(uuidgen)'"
  }'
```

6. **Ödeme Durumunu Kontrol Et:**
```bash
curl http://localhost:3000/api/v1/public/payments/PAYMENT_ID/status \
  -H "X-Session-Token: SESSION_TOKEN"
```

---

## 🧪 Test Araçları

### Postman Collection

Swagger'dan Postman collection export edebilirsin:
```
http://localhost:3000/api/docs
```

### cURL ile Test

Yukarıdaki komutları terminal'de direkt çalıştırabilirsin.

### Browser'da Test

Swagger UI kullanarak tarayıcıdan test edebilirsin:
```
http://localhost:3000/api/docs
```

---

## 📊 Mevcut Test Verileri

### Masa 1 - Pencere Kenarı
- **Fatura:** 490.50 TRY
- **Durum:** OPEN (Açık)
- **Ürünler:**
  - 2x Izgara Köfte (85.00 TRY)
  - 1x Çoban Salata (45.00 TRY)
  - 3x Ayran (15.00 TRY)
  - 2x Baklava (35.00 TRY)

### Masa 2 - Bahçe
- **Fatura:** 926.50 TRY
- **Durum:** OPEN (Açık)
- **Ürünler:**
  - 3x Karışık Izgara (125.00 TRY)
  - 2x Mevsim Salata (55.00 TRY)
  - 4x Coca Cola (18.00 TRY)
  - 2x Künefe (45.00 TRY)

### Masa 3 - Balkon
- **Fatura:** 218.00 TRY
- **Durum:** PARTIALLY_PAID (Kısmi Ödenmiş)
- **Ürünler:**
  - 4x Lahmacun (2 ödendi, 2 kaldı)

---

## 🔍 Hata Senaryoları

### Geçersiz QR Token
```bash
curl -X POST http://localhost:3000/api/v1/public/qr/validate \
  -H "Content-Type: application/json" \
  -d '{"token": "invalid-token"}'
```

**Beklenen:** 401 Unauthorized

### Süresi Dolmuş Session
```bash
curl http://localhost:3000/api/v1/public/bills/BILL_ID \
  -H "X-Session-Token: expired-token"
```

**Beklenen:** 401 Unauthorized

### Fazla Ödeme Denemesi
```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: SESSION_TOKEN" \
  -d '{
    "billId": "BILL_ID",
    "paymentType": "CUSTOM_AMOUNT",
    "customAmount": "999999.99"
  }'
```

**Beklenen:** 400 Bad Request - Overpayment

---

## 💡 İpuçları

1. **Session Token'ı Sakla:** Her istekte kullanman gerekiyor
2. **Idempotency Key:** Her ödeme için benzersiz UUID kullan
3. **Rate Limiting:** Çok hızlı istek atma, 5 ödeme/15dk limiti var
4. **Mock Provider:** Şu anda mock provider kullanılıyor, tüm ödemeler otomatik SUCCESS oluyor

---

## 🚀 Sonraki Adımlar

- [ ] Postman collection oluştur
- [ ] Frontend entegrasyonu
- [ ] Gerçek payment provider entegrasyonu (Stripe/iyzico)
- [ ] Webhook testleri
- [ ] Load testing

---

**Başarılar! 🎉**
