# Tam Test Rehberi - QR Payment System

## ✅ Sistem Durumu

- **Backend**: http://localhost:3000/api/v1 ✓
- **Frontend**: http://localhost:5177 ✓

## 🚀 Hızlı Test (Otomatik Script)

En kolay yol otomatik script kullanmak:

```bash
./create-test-bill.sh
```

Bu script:
1. Test bill oluşturur
2. QR token üretir
3. Size açmanız gereken URL'yi verir

Çıktıdaki URL'yi kopyalayıp tarayıcıda açın!

---

## 📝 Manuel Test Adımları

### 1. Test Bill Oluştur

```bash
curl -X POST http://localhost:3000/api/v1/admin/bills \
  -H "Content-Type: application/json" \
  -d '{
    "tableNumber": "15",
    "restaurantName": "Lezzet Durağı",
    "restaurantImage": "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800",
    "items": [
      {
        "name": "Adana Kebap",
        "quantity": 2,
        "unitPrice": 85.00
      },
      {
        "name": "Ayran",
        "quantity": 2,
        "unitPrice": 15.00
      },
      {
        "name": "Künefe",
        "quantity": 1,
        "unitPrice": 65.00
      }
    ],
    "subtotal": 265.00,
    "tax": 23.85,
    "serviceCharge": 13.25,
    "discount": 0,
    "grandTotal": 302.10
  }'
```

**Beklenen Yanıt:**
```json
{
  "id": "f488d973-e2c5-4a70-9e7a-1911a1fbded0",
  "tableNumber": 15,
  "tableId": "7a88a4de-af46-4b01-977d-6ff0756c0f57",
  "restaurantName": "Lezzet Durağı",
  "subtotal": "265",
  "tax": "23.85",
  "serviceCharge": "13.25",
  "grandTotal": "302.1",
  "items": [
    {
      "id": "8ca83443-d5e9-405b-84fe-b1b9526e79a8",
      "name": "Adana Kebap",
      "quantity": 2,
      "unitPrice": "85",
      "total": "185.3"
    },
    {
      "id": "9a85a482-c029-4d88-b5c5-c9773493bb34",
      "name": "Ayran",
      "quantity": 2,
      "unitPrice": "15",
      "total": "32.7"
    },
    {
      "id": "f4574d8b-c503-4921-ad48-d6ecdc9285f6",
      "name": "Künefe",
      "quantity": 1,
      "unitPrice": "65",
      "total": "70.85"
    }
  ]
}
```

**ÖNEMLİ:** `tableId` değerini kopyalayın!

### 2. QR Token Oluştur

Yukarıdaki `tableId`'yi kullanın:

```bash
curl -X POST http://localhost:3000/api/v1/admin/qr/generate \
  -H "Content-Type: application/json" \
  -d '{
    "tableId": "7a88a4de-af46-4b01-977d-6ff0756c0f57",
    "expiresInMinutes": 60
  }'
```

**Beklenen Yanıt:**
```json
{
  "qrToken": "eyJkYXRhIjp7InRhYmxlSWQiOiI3YTg4YTRkZS1hZjQ2LTRiMDEtOTc3ZC02ZmYwNzU2YzBmNTcifSwidGltZXN0YW1wIjoxNzc1OTE2MzEyMDc3fQ.665d816965fc19900a46adf12583ff7a7115ef748f9ead71f1be9faec192e024",
  "tableId": "7a88a4de-af46-4b01-977d-6ff0756c0f57",
  "qrCodeUrl": "http://localhost:5173/pay/eyJkYXRhIjp7InRhYmxlSWQiOiI3YTg4YTRkZS1hZjQ2LTRiMDEtOTc3ZC02ZmYwNzU2YzBmNTcifSwidGltZXN0YW1wIjoxNzc1OTE2MzEyMDc3fQ.665d816965fc19900a46adf12583ff7a7115ef748f9ead71f1be9faec192e024",
  "expiresAt": "2026-04-11T15:05:12.077Z"
}
```

**ÖNEMLİ:** `qrToken` değerini kopyalayın!

### 3. Frontend'i Aç

Tarayıcıda şu URL'yi açın (qrToken'ı yapıştırın):

```
http://localhost:5177/pay/BURAYA_QR_TOKEN_YAPIŞTIR
```

**Örnek:**
```
http://localhost:5177/pay/eyJkYXRhIjp7InRhYmxlSWQiOiI3YTg4YTRkZS1hZjQ2LTRiMDEtOTc3ZC02ZmYwNzU2YzBmNTcifSwidGltZXN0YW1wIjoxNzc1OTE2MzEyMDc3fQ.665d816965fc19900a46adf12583ff7a7115ef748f9ead71f1be9faec192e024
```

---

## � Test Senaryoları

### Senaryo A: Tüm Hesabı Öde
1. Ana ekranda "Kalanı öde" butonuna tıklayın
2. Mock ödeme sayfasına yönlendirileceksiniz

### Senaryo B: Kendi Ürünlerini Öde
1. "Hesabı böl" butonuna tıklayın
2. "Kendi ürünlerini öde" seçeneğini seçin
3. Ürünleri seçin:
   - Adana Kebap için + butonuna tıklayın (1 veya 2 adet)
   - Ayran için + butonuna tıklayın (1 veya 2 adet)
4. Alt kısımda toplam tutarı görün
5. "Onayla" butonuna tıklayın
6. Mock ödeme sayfasına yönlendirileceksiniz

### Senaryo C: Dil Değiştirme
1. Sağ üstteki dil butonuna tıklayın
2. TR ↔ EN arasında geçiş yapın
3. Tüm metinlerin değiştiğini görün

---

## 📱 Mobil Test

### Chrome DevTools ile
1. F12 tuşuna basın
2. Toggle device toolbar (Ctrl+Shift+M veya Cmd+Shift+M)
3. iPhone 14 Pro seçin
4. Yukarıdaki senaryoları test edin

### Gerçek Cihazda
1. Bilgisayarınızın IP adresini bulun:
   ```bash
   # macOS/Linux
   ifconfig | grep "inet "
   
   # Windows
   ipconfig
   ```

2. Frontend'i host modunda başlatın:
   ```bash
   cd qr-payment-frontend
   npm run dev -- --host
   ```

3. Mobil cihazdan açın:
   ```
   http://YOUR_IP:5177/pay/QR_TOKEN
   ```

---

## 🎨 Görsel Kontrol Listesi

### Ana Ekran (BillView)
- [ ] Üstte "qrPayTheBill.app" URL bar'ı
- [ ] Restoran fotoğrafı görünüyor
- [ ] Masa numarası: "Masa 15"
- [ ] "HESABIN" başlığı (büyük, bold)
- [ ] Toplam tutar: "₺302.10" (büyük)
- [ ] Ürün listesi:
  - [ ] 2 Adana Kebap ₺185.30
  - [ ] 2 Ayran ₺32.70
  - [ ] 1 Künefe ₺70.85
- [ ] "Hesabı böl" butonu (siyah, yuvarlak)
- [ ] "Kalanı öde" butonu (siyah, yuvarlak)
- [ ] Sağ üstte dil değiştirme butonu (TR/EN)

### Split Seçenekleri (SplitOptions)
- [ ] Geri butonu (sol üst, beyaz yuvarlak)
- [ ] "Hesabı böl" başlığı
- [ ] 3 seçenek butonu (siyah, ikonlu):
  - [ ] Kendi ürünlerini öde (List ikonu)
  - [ ] Eşit böl (Users ikonu)
  - [ ] Özel tutar öde (Edit3 ikonu)
- [ ] Dil değiştirme butonu

### Ürün Seçimi (ItemSelection)
- [ ] Geri butonu (sol üst)
- [ ] "Kendi ürünlerini öde" başlığı
- [ ] X butonu (sağ üst)
- [ ] Her ürün için beyaz kart
- [ ] + butonu (siyah, yuvarlak)
- [ ] - butonu (gri, yuvarlak, seçilince görünür)
- [ ] Miktar gösterimi
- [ ] Alt kısımda "Toplam" ve tutar
- [ ] "Onayla" butonu (gri → siyah seçim yapınca)
- [ ] Dil değiştirme butonu

---

## 🔧 API Endpoint'leri

### Admin Endpoints
- `POST /api/v1/admin/bills` - Test bill oluştur
- `POST /api/v1/admin/qr/generate` - QR token oluştur
- `GET /api/v1/admin/bills/:id` - Bill detaylarını getir

### Public Endpoints
- `POST /api/v1/public/qr/validate` - QR token doğrula, session oluştur
- `GET /api/v1/public/bills/:billId` - Bill detaylarını getir (session gerekli)
- `POST /api/v1/public/payments/initiate` - Ödeme başlat (session gerekli)

---

## 🐛 Sorun Giderme

### "Hesap yüklenemedi" Hatası
**Sebep:** QR token geçersiz veya süresi dolmuş

**Çözüm:**
1. Yeni bir QR token oluşturun
2. Backend'in çalıştığından emin olun
3. Browser console'da hata mesajlarını kontrol edin

### CORS Hatası
**Sebep:** Frontend ve backend farklı portlarda

**Çözüm:** Backend'de CORS zaten açık, sorun olmamalı. Eğer hata alırsanız:
```bash
# Backend .env dosyasını kontrol edin
CORS_ORIGIN=http://localhost:5177
```

### "Table not found" Hatası
**Sebep:** Yanlış tableId kullanıldı

**Çözüm:**
- Bill oluştururken dönen `tableId`'yi kullandığınızdan emin olun
- Veritabanında table kaydının olduğunu kontrol edin

### Frontend Boş Sayfa
**Sebep:** API çağrısı başarısız

**Çözüm:**
1. Browser console'u kontrol edin (F12)
2. Network sekmesinde API çağrılarını kontrol edin
3. QR token'ın URL'de doğru olduğunu kontrol edin
4. Backend loglarını kontrol edin

### Ürün Fiyatları ₺0.00 Görünüyor
**Sebep:** Backend'den gelen veri formatı yanlış

**Çözüm:**
- Sayfayı yenileyin (Ctrl+R veya Cmd+R)
- Yeni bir bill oluşturun
- Browser cache'i temizleyin

---

## 📊 Test Verileri

### Örnek Bill 1: Türk Mutfağı
```json
{
  "tableNumber": "15",
  "restaurantName": "Lezzet Durağı",
  "items": [
    {"name": "Adana Kebap", "quantity": 2, "unitPrice": 85.00},
    {"name": "Ayran", "quantity": 2, "unitPrice": 15.00},
    {"name": "Künefe", "quantity": 1, "unitPrice": 65.00}
  ],
  "subtotal": 265.00,
  "tax": 23.85,
  "serviceCharge": 13.25,
  "grandTotal": 302.10
}
```

### Örnek Bill 2: Kahvaltı
```json
{
  "tableNumber": "8",
  "restaurantName": "Sabah Keyfi",
  "items": [
    {"name": "Serpme Kahvaltı", "quantity": 2, "unitPrice": 120.00},
    {"name": "Çay", "quantity": 4, "unitPrice": 8.00},
    {"name": "Menemen", "quantity": 1, "unitPrice": 45.00}
  ],
  "subtotal": 317.00,
  "tax": 28.53,
  "serviceCharge": 15.85,
  "grandTotal": 361.38
}
```

### Örnek Bill 3: Fast Food
```json
{
  "tableNumber": "22",
  "restaurantName": "Burger House",
  "items": [
    {"name": "Cheeseburger", "quantity": 3, "unitPrice": 65.00},
    {"name": "Patates Kızartması", "quantity": 3, "unitPrice": 35.00},
    {"name": "Kola", "quantity": 3, "unitPrice": 20.00}
  ],
  "subtotal": 360.00,
  "tax": 32.40,
  "serviceCharge": 18.00,
  "grandTotal": 410.40
}
```

---

## ✅ Başarı Kriterleri

- [ ] Bill başarıyla oluşturuldu
- [ ] QR token başarıyla oluşturuldu
- [ ] Frontend QR token'ı okuyup session oluşturdu
- [ ] Bill detayları doğru görüntüleniyor
- [ ] Ürün listesi ve fiyatlar doğru
- [ ] Toplam tutar doğru (₺302.10)
- [ ] Split seçenekleri açılıyor
- [ ] Ürün seçimi çalışıyor
- [ ] + / - butonları çalışıyor
- [ ] Toplam tutar doğru hesaplanıyor
- [ ] Dil değiştirme çalışıyor (TR ↔ EN)
- [ ] Mobil görünüm düzgün
- [ ] Tasarım temiz ve modern

---

## 🎉 Özellikler

### ✅ Tamamlanan
- QR kod okutma ve session oluşturma
- Hesap detaylarını görüntüleme
- "Kalanı öde" (tüm hesabı öde)
- "Kendi ürünlerini öde" (seçili ürünleri öde)
- Ürün seçimi ve miktar ayarlama
- Dil desteği (Türkçe/İngilizce)
- Mobil-uyumlu responsive tasarım
- Modern minimalist UI

### 🚧 Yakında Eklenecek
- Eşit bölme (Divide equally)
- Özel tutar (Custom amount)
- Gerçek ödeme provider entegrasyonu
- Ödeme durumu sayfası
- Ödeme geçmişi

---

## 💡 İpuçları

1. **Hızlı Test:** `./create-test-bill.sh` scriptini kullanın
2. **Dil Değiştirme:** Sağ üstteki butona tıklayın
3. **Mobil Test:** Chrome DevTools'da cihaz simülatörü kullanın
4. **Debug:** Browser console ve Network sekmesini açık tutun
5. **Yeni Bill:** Her test için yeni bill oluşturun

---

## 📞 Destek

Sorun yaşarsanız:
1. Backend loglarını kontrol edin
2. Browser console'u kontrol edin
3. Network sekmesinde API çağrılarını inceleyin
4. QR token'ın geçerli olduğundan emin olun
5. Gerekirse sistemi yeniden başlatın

**Başarılar! 🚀**
