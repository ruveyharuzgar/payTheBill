# Phase 2: QR & Session - Test Rehberi

## 🎯 Phase 2'de Eklenenler

### Yeni Modüller
- ✅ QR Module - QR token oluşturma ve doğrulama
- ✅ Session Module - Müşteri oturum yönetimi
- ✅ Bill Module - Hesap görüntüleme

### Yeni Endpoints
- ✅ `POST /api/v1/public/qr/validate` - QR kod doğrulama
- ✅ `GET /api/v1/public/bills/:billId` - Hesap detayları

## 🚀 Çalıştırma Adımları

### 1. Backend'i Başlat

Eğer çalışmıyorsa:
```bash
cd qr-payment-backend
npm run start:dev
```

✅ Şunu görmelisin:
```
[Nest] INFO  Application is running on: http://localhost:3000/api/v1
```

### 2. Swagger UI'ı Aç

Tarayıcıda:
```
http://localhost:3000/api/docs
```

Şimdi yeni endpoint'leri göreceksin:
- **qr** tag'i altında: `POST /public/qr/validate`
- **bills** tag'i altında: `GET /public/bills/{billId}`

## 🧪 Manuel Test (Postman/Insomnia)

### Test 1: QR Token Oluştur (Script ile)

Önce bir QR token oluşturalım. Node.js script'i:

```bash
# qr-payment-backend klasöründe
node test-qr-generate.js
```

Bu script bir QR token oluşturacak. Çıktı:
```
QR Token for Table 1:
eyJkYXRhIjp7InRhYmxlSWQiOiJ1dWlkIn0sInRpbWVzdGFtcCI6MTcwNDEwMDAwMDAwMH0.abc123signature
```

### Test 2: QR Token Doğrula

**Request:**
```http
POST http://localhost:3000/api/v1/public/qr/validate
Content-Type: application/json

{
  "token": "YUKARDA_OLUŞAN_TOKEN"
}
```

**Expected Response (200):**
```json
{
  "sessionId": "uuid",
  "sessionToken": "secure-random-token-abc123",
  "expiresAt": "2024-01-01T12:00:00Z",
  "bill": {
    "id": "bill-uuid",
    "tableNumber": 1,
    "status": "OPEN",
    "subtotal": "450.00",
    "taxAmount": "40.50",
    "grandTotal": "490.50",
    "remainingBalance": "490.50",
    "currency": "TRY"
  }
}
```

✅ **Session token'ı kaydet!** Sonraki isteklerde kullanacaksın.

### Test 3: Hesap Detaylarını Gör

**Request:**
```http
GET http://localhost:3000/api/v1/public/bills/{BILL_ID}
X-Session-Token: YUKARDA_ALINAN_SESSION_TOKEN
```

**Expected Response (200):**
```json
{
  "id": "bill-uuid",
  "tableNumber": 1,
  "status": "OPEN",
  "subtotal": "450.00",
  "taxAmount": "40.50",
  "serviceCharge": "0.00",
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
      "remainingQuantity": 2,
      "canPay": true
    },
    {
      "id": "item-uuid-2",
      "name": "Çoban Salata",
      "quantity": 1,
      "unitPrice": "65.00",
      "total": "70.85",
      "paidQuantity": 0,
      "remainingQuantity": 1,
      "canPay": true
    }
  ],
  "openedAt": "2024-01-01T10:00:00Z"
}
```

## 🧪 Test Senaryoları

### ✅ Başarılı Senaryolar

#### 1. QR Doğrulama + Hesap Görüntüleme
```bash
# 1. QR token oluştur
node test-qr-generate.js

# 2. Token'ı doğrula (Postman)
POST /api/v1/public/qr/validate
Body: { "token": "..." }

# 3. Session token al

# 4. Hesabı görüntüle (Postman)
GET /api/v1/public/bills/{billId}
Header: X-Session-Token: ...
```

#### 2. Farklı Masalar
```bash
# Masa 2 için QR oluştur
node test-qr-generate.js 2

# Doğrula ve farklı hesabı gör
```

### ❌ Hata Senaryoları

#### 1. Geçersiz QR Token
```http
POST /api/v1/public/qr/validate
Body: { "token": "invalid-token" }

Expected: 400 Bad Request
{
  "statusCode": 400,
  "errorCode": "INVALID_QR_TOKEN",
  "message": "Invalid QR token"
}
```

#### 2. Süresi Dolmuş QR Token
```bash
# 30 dakika bekle veya eski token kullan

Expected: 400 Bad Request
{
  "statusCode": 400,
  "errorCode": "EXPIRED_QR_TOKEN",
  "message": "QR token has expired"
}
```

#### 3. Session Token Olmadan Hesap Görüntüleme
```http
GET /api/v1/public/bills/{billId}
# X-Session-Token header'ı yok

Expected: 401 Unauthorized
{
  "statusCode": 401,
  "errorCode": "INVALID_SESSION",
  "message": "Session token required"
}
```

#### 4. Geçersiz Session Token
```http
GET /api/v1/public/bills/{billId}
X-Session-Token: invalid-token

Expected: 401 Unauthorized
{
  "statusCode": 401,
  "errorCode": "INVALID_SESSION",
  "message": "Invalid session"
}
```

#### 5. Yanlış Hesap Erişimi
```http
# Session masa 1 için ama masa 2'nin hesabını istiyorsun
GET /api/v1/public/bills/{MASA_2_BILL_ID}
X-Session-Token: MASA_1_SESSION_TOKEN

Expected: 403 Forbidden
{
  "statusCode": 403,
  "message": "Session not associated with this bill"
}
```

## 📊 TablePlus ile Kontrol

### Session'ları Gör
```sql
SELECT 
  cs.id,
  cs.token,
  cs.billId,
  cs.expiresAt,
  cs.ipAddress,
  b.id as bill_id,
  t.number as table_number
FROM customer_sessions cs
JOIN bills b ON cs.billId = b.id
JOIN tables t ON b.tableId = t.id
ORDER BY cs.createdAt DESC;
```

### Aktif Session'lar
```sql
SELECT * FROM customer_sessions
WHERE expiresAt > NOW()
ORDER BY createdAt DESC;
```

## 🔧 QR Token Generator Script

Dosya oluştur: `qr-payment-backend/test-qr-generate.js`

```javascript
const crypto = require('crypto');

// Config
const QR_TOKEN_SECRET = 'dev-qr-token-secret-change-in-production-12345678';

// Table ID'leri (seed data'dan)
const TABLE_IDS = {
  1: 'table-1-uuid', // TablePlus'tan al
  2: 'table-2-uuid',
  3: 'table-3-uuid',
};

function generateSignedToken(data, secret) {
  const timestamp = Date.now();
  const payload = JSON.stringify({ data, timestamp });
  const signature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  
  const token = Buffer.from(payload).toString('base64url');
  return `${token}.${signature}`;
}

// Komut satırından masa numarası al
const tableNumber = process.argv[2] || '1';
const tableId = TABLE_IDS[tableNumber];

if (!tableId) {
  console.error('Geçersiz masa numarası. 1, 2 veya 3 olmalı.');
  process.exit(1);
}

const token = generateSignedToken({ tableId }, QR_TOKEN_SECRET);

console.log(`\nQR Token for Table ${tableNumber}:`);
console.log(token);
console.log('\nBu token\'ı POST /api/v1/public/qr/validate endpoint\'ine gönder.\n');
```

**Kullanım:**
```bash
# Masa 1 için
node test-qr-generate.js 1

# Masa 2 için
node test-qr-generate.js 2

# Masa 3 için
node test-qr-generate.js 3
```

## ✅ Acceptance Criteria Kontrolü

- [x] QR token oluşturulabiliyor
- [x] QR token doğrulanabiliyor
- [x] Session oluşturuluyor
- [x] Session token dönüyor
- [x] Hesap görüntülenebiliyor
- [x] Session expiration çalışıyor
- [x] Geçersiz token'lar reddediliyor
- [x] Rate limiting aktif
- [x] Swagger dokümantasyonu var
- [x] Hata mesajları açık

## 🎉 Phase 2 Tamamlandı!

Şimdi yapabileceklerin:
1. ✅ QR kod okutma simülasyonu
2. ✅ Session oluşturma
3. ✅ Hesap görüntüleme
4. ✅ Ürünleri görme

**Sonraki Phase 3'te:**
- Ödeme başlatma
- Idempotency
- Full payment
- Remaining balance payment
- Mock payment provider

---

**Hazır mısın Phase 3'e geçmeye? 🚀**
