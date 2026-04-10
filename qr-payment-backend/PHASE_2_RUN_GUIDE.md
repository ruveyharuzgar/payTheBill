# 🚀 Phase 2 - Çalıştırma Rehberi

## Adım 1: Backend'i Başlat

```bash
cd qr-payment-backend
npm run start:dev
```

✅ Başarılı! Şunu görmelisin:
```
[Nest] INFO  Database connected successfully
[Nest] INFO  Redis connected successfully  
[Nest] INFO  Application is running on: http://localhost:3000/api/v1
```

## Adım 2: Table ID'leri Al

TablePlus'ı aç ve şu sorguyu çalıştır:

```sql
SELECT id, number, name FROM tables;
```

Çıktı:
```
id                                   | number | name
-------------------------------------|--------|--------
abc-123-uuid-table-1                 | 1      | Table 1
def-456-uuid-table-2                 | 2      | Table 2
ghi-789-uuid-table-3                 | 3      | Table 3
```

**Table 1'in ID'sini kopyala** (örn: `abc-123-uuid-table-1`)

## Adım 3: QR Token Oluştur

```bash
node scripts/generate-qr-token.js abc-123-uuid-table-1
```

Çıktı:
```
✅ QR Token Generated!

Table ID: abc-123-uuid-table-1

Token:
eyJkYXRhIjp7InRhYmxlSWQiOiJhYmMtMTIzLXV1aWQtdGFibGUtMSJ9LCJ0aW1lc3RhbXAiOjE3MDQxMDAwMDAwMDB9.a1b2c3d4e5f6...

📤 Test with:
POST http://localhost:3000/api/v1/public/qr/validate
...
```

**Token'ı kopyala!**

## Adım 4: Postman/Insomnia ile Test Et

### Test 1: QR Doğrula

**Request:**
```
POST http://localhost:3000/api/v1/public/qr/validate
Content-Type: application/json

{
  "token": "YUKARDA_KOPYALADIĞIN_TOKEN"
}
```

**Response:**
```json
{
  "sessionId": "session-uuid-123",
  "sessionToken": "secure-random-token-abc123xyz",
  "expiresAt": "2024-01-01T12:00:00Z",
  "bill": {
    "id": "bill-uuid-456",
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

✅ **sessionToken ve bill.id'yi kaydet!**

### Test 2: Hesap Detaylarını Gör

**Request:**
```
GET http://localhost:3000/api/v1/public/bills/BILL_ID_BURAYA
X-Session-Token: SESSION_TOKEN_BURAYA
```

**Response:**
```json
{
  "id": "bill-uuid-456",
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
      "id": "item-1",
      "name": "Izgara Köfte",
      "quantity": 2,
      "unitPrice": "120.00",
      "total": "261.60",
      "paidQuantity": 0,
      "remainingQuantity": 2,
      "canPay": true
    },
    {
      "id": "item-2",
      "name": "Çoban Salata",
      "quantity": 1,
      "unitPrice": "65.00",
      "total": "70.85",
      "paidQuantity": 0,
      "remainingQuantity": 1,
      "canPay": true
    },
    {
      "id": "item-3",
      "name": "Ayran",
      "quantity": 3,
      "unitPrice": "25.00",
      "total": "81.75",
      "paidQuantity": 0,
      "remainingQuantity": 3,
      "canPay": true
    },
    {
      "id": "item-4",
      "name": "Baklava",
      "quantity": 2,
      "unitPrice": "85.00",
      "total": "185.30",
      "paidQuantity": 0,
      "remainingQuantity": 2,
      "canPay": true
    }
  ],
  "openedAt": "2024-01-01T10:00:00Z"
}
```

## Adım 5: Swagger UI ile Test Et

Alternatif olarak Swagger UI kullanabilirsin:

1. Tarayıcıda aç: http://localhost:3000/api/docs

2. **qr** tag'ini aç

3. **POST /public/qr/validate** endpoint'ini aç

4. "Try it out" tıkla

5. Token'ı yapıştır:
```json
{
  "token": "YUKARDA_OLUŞTURDUĞUN_TOKEN"
}
```

6. "Execute" tıkla

7. Response'u gör ve sessionToken'ı kopyala

8. **bills** tag'ini aç

9. **GET /public/bills/{billId}** endpoint'ini aç

10. "Try it out" tıkla

11. billId'yi gir

12. "X-Session-Token" header'ına sessionToken'ı yapıştır

13. "Execute" tıkla

## 🎯 Başarı Kriterleri

✅ QR token oluşturuldu  
✅ QR doğrulandı  
✅ Session oluşturuldu  
✅ Hesap görüntülendi  
✅ Ürünler listelendi  

## 🐛 Sorun Giderme

### "Invalid QR token"
- Token'ı doğru kopyaladığından emin ol
- Token 30 dakikadan eski olabilir, yeni oluştur

### "Session token required"
- X-Session-Token header'ını eklemeyi unutma
- Header adı tam olarak "X-Session-Token" olmalı

### "Session not associated with this bill"
- Farklı masanın hesabını görmeye çalışıyorsun
- Doğru billId kullandığından emin ol

### "Bill not found"
- billId'yi doğru yazdığından emin ol
- TablePlus'ta bills tablosunu kontrol et

## 📊 TablePlus ile Kontrol

### Session'ları Gör
```sql
SELECT 
  cs.id,
  cs.token,
  cs.expiresAt,
  b.id as bill_id,
  t.number as table_number
FROM customer_sessions cs
JOIN bills b ON cs.billId = b.id
JOIN tables t ON b.tableId = t.id
ORDER BY cs.createdAt DESC
LIMIT 10;
```

### Aktif Session'lar
```sql
SELECT * FROM customer_sessions
WHERE expiresAt > NOW()
ORDER BY createdAt DESC;
```

## 🎉 Tamamlandı!

Phase 2 başarıyla çalışıyor! Şimdi:

1. ✅ QR kod okutma simülasyonu yapabiliyorsun
2. ✅ Session oluşturabiliyorsun
3. ✅ Hesap görüntüleyebiliyorsun
4. ✅ Ürünleri görebiliyorsun

**Phase 3'e hazırsın! 🚀**

Phase 3'te eklenecekler:
- Ödeme başlatma
- Idempotency
- Full payment
- Remaining balance payment
- Mock payment provider

---

**Sorular?** PHASE_2_TESTING.md dosyasına bak!
