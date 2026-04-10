# ⚡ Hızlı Test Rehberi

## ✅ Backend Çalışıyor!

**URL**: http://localhost:3000/api/v1  
**Swagger**: http://localhost:3000/api/docs

---

## 🎯 5 Dakikada Test Et

### Test Verileri (Database'den)

```
Masa 1:
- Table ID: 912e2cbd-af50-488a-a27f-8cd30515c3da
- Bill ID: ddc829fd-e880-4bf3-8b20-58bfdef034a8
- Tutar: 490.50 TRY
- Durum: OPEN

Masa 2:
- Table ID: 26136d8c-17d5-4500-8d5d-7ba340b40913
- Bill ID: c3e39da3-b9fb-40a0-a02d-645d2c35d21d
- Tutar: 926.50 TRY
- Durum: OPEN

Masa 3:
- Table ID: 16a14fdb-01dc-4b4a-ab84-878607618dd1
- Bill ID: d43b1996-bbaa-4282-95ac-3adeae407f1b
- Tutar: 218.00 TRY
- Durum: PARTIALLY_PAID
```

---

## 📱 Test Adımları

### 1️⃣ QR Token Oluştur (Masa 1)

```bash
cd qr-payment-backend
npm run qr:generate 912e2cbd-af50-488a-a27f-8cd30515c3da
```

**Çıktı:**
```
QR Token: eyJkYXRhIjp7InRhYmxlSWQiOiI5MTJlMmNiZC1hZjUwLTQ4OGEtYTI3Zi04Y2QzMDUxNWMzZGEifSwidGltZXN0YW1wIjoxNzEyNzU0MDMxNjc5fQ.abc123...
```

Token'ı kopyala! ⬆️

---

### 2️⃣ Session Başlat

**Postman/Insomnia/cURL:**

```bash
curl -X POST http://localhost:3000/api/v1/public/qr/validate \
  -H "Content-Type: application/json" \
  -d '{
    "token": "BURAYA_TOKEN_YAPISTIR"
  }'
```

**Response:**
```json
{
  "sessionId": "...",
  "sessionToken": "session-abc123...",
  "expiresAt": "2026-04-10T12:40:31.000Z",
  "bill": {
    "id": "ddc829fd-e880-4bf3-8b20-58bfdef034a8",
    "status": "OPEN",
    "grandTotal": "490.50",
    "remainingBalance": "490.50",
    "currency": "TRY",
    "items": [...]
  }
}
```

**sessionToken**'ı kopyala! ⬆️

---

### 3️⃣ Payment Quote Al

```bash
curl -X POST http://localhost:3000/api/v1/public/payments/quote \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: BURAYA_SESSION_TOKEN" \
  -d '{
    "billId": "ddc829fd-e880-4bf3-8b20-58bfdef034a8",
    "type": "FULL"
  }'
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
  "items": [...]
}
```

---

### 4️⃣ Ödeme Yap (Başarılı)

```bash
curl -X POST http://localhost:3000/api/v1/public/payments/initiate \
  -H "Content-Type: application/json" \
  -H "X-Session-Token: BURAYA_SESSION_TOKEN" \
  -H "X-Idempotency-Key: 550e8400-e29b-41d4-a716-446655440001" \
  -d '{
    "billId": "ddc829fd-e880-4bf3-8b20-58bfdef034a8",
    "type": "FULL",
    "amount": "490.50",
    "cardToken": "mock-card-token-4242"
  }'
```

**Response:**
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

🎉 **BAŞARILI!**

---

### 5️⃣ Database'de Kontrol Et

**TablePlus'ta:**

```sql
SELECT 
  p.id,
  p.status,
  p.amount,
  b.status as bill_status
FROM payments p
JOIN bills b ON p.billId = b.id
WHERE b.id = 'ddc829fd-e880-4bf3-8b20-58bfdef034a8'
ORDER BY p.createdAt DESC
LIMIT 1;
```

**Beklenen:**
- payment.status = 'SUCCESS'
- bill.status = 'PAID'

✅ **Ödeme başarıyla tamamlandı!**

---

## 🧪 Diğer Test Senaryoları

### ❌ Reddedilen Kart
```json
{
  "cardToken": "mock-card-token-0000"
}
```

### ❌ Yetersiz Bakiye
```json
{
  "cardToken": "mock-card-token-0001"
}
```

### 🔄 3D Secure
```json
{
  "cardToken": "mock-card-token-3ds"
}
```

### ⏱️ Timeout (5s gecikme)
```json
{
  "cardToken": "mock-card-token-timeout"
}
```

---

## 📊 Test Card Tokens

| Token | Sonuç |
|-------|-------|
| `mock-card-token-4242` | ✅ SUCCESS |
| `mock-card-token-0000` | ❌ DECLINED |
| `mock-card-token-0001` | ❌ INSUFFICIENT_FUNDS |
| `mock-card-token-3ds` | 🔄 REQUIRES_ACTION |
| `mock-card-token-timeout` | ⏱️ SUCCESS (5s) |

---

## 🌐 Swagger UI

Tarayıcıda aç: http://localhost:3000/api/docs

Tüm endpoint'leri görsel olarak test edebilirsin!

---

## 📚 Detaylı Dokümantasyon

- `PHASE_3_TEST_SCENARIOS.md` - Tüm test senaryoları (10 senaryo)
- `BACKEND_RUNNING_SUMMARY.md` - Backend özeti
- `qr-payment-backend/PHASE_3_RUN_GUIDE.md` - Detaylı rehber

---

## 🎉 Başarı!

5 dakikada:
1. ✅ QR token oluşturdun
2. ✅ Session başlattın
3. ✅ Quote aldın
4. ✅ Ödeme yaptın
5. ✅ Database'de kontrol ettin

**Phase 3 tamamlandı! 🚀**
