# Frontend Demo ve Test

## ✅ Sistem Durumu

- **Backend**: http://localhost:3000 ✓
- **Frontend**: http://localhost:5177 ✓

## 🎯 Hızlı Test

### 1. Test Bill Oluştur

```bash
curl -X POST http://localhost:3000/admin/bills \
  -H "Content-Type: application/json" \
  -d '{
    "tableNumber": "611",
    "restaurantName": "Bouillon",
    "restaurantImage": "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800",
    "items": [
      {
        "name": "Chardonnay (Blanc) - 150cl",
        "quantity": 1,
        "unitPrice": 22.80,
        "category": "Drinks"
      },
      {
        "name": "Profiterole, glace au lait & chocolat chaud",
        "quantity": 1,
        "unitPrice": 4.80,
        "category": "Desserts"
      },
      {
        "name": "Steak frites, sauce au poivre",
        "quantity": 4,
        "unitPrice": 12.60,
        "category": "Main Course"
      }
    ],
    "subtotal": 78.00,
    "tax": 7.02,
    "serviceCharge": 3.90,
    "discount": 0,
    "grandTotal": 88.92
  }'
```

Yanıt:
```json
{
  "id": "bill-uuid-here",
  "tableNumber": "611",
  ...
}
```

### 2. QR Token Oluştur

Bill ID'yi yukarıdaki yanıttan alın ve kullanın:

```bash
curl -X POST http://localhost:3000/admin/qr/generate \
  -H "Content-Type: application/json" \
  -d '{
    "billId": "BILL_ID_BURAYA",
    "expiresInMinutes": 60
  }'
```

Yanıt:
```json
{
  "qrToken": "abc123def456...",
  "qrCodeUrl": "http://localhost:3000/qr/abc123def456...",
  "expiresAt": "2026-04-11T17:41:00Z"
}
```

### 3. Frontend'i Aç

Tarayıcıda:
```
http://localhost:5177/pay/abc123def456...
```

## 📱 Test Senaryoları

### Senaryo 1: Tüm Hesabı Öde
1. Ana ekranda "Pay what's left" butonuna tıkla
2. Ödeme sayfasına yönlendirileceksin
3. Mock ödeme ile test et

### Senaryo 2: Kendi Ürünlerini Öde
1. "Split the bill" butonuna tıkla
2. "Pay for your items" seçeneğini seç
3. Ürünleri seç (+ butonları ile)
4. "Confirm" butonuna tıkla
5. Ödeme sayfasına yönlendirileceksin

### Senaryo 3: Mobil Test
1. Chrome DevTools aç (F12)
2. Toggle device toolbar (Ctrl+Shift+M veya Cmd+Shift+M)
3. iPhone 14 Pro seç
4. Akışı test et

## 🎨 Tasarım Özellikleri

### Ana Ekran
- ✅ Restoran fotoğrafı (üstte)
- ✅ Masa numarası ve bill ID
- ✅ "HESABIN" başlığı (büyük, bold)
- ✅ Toplam tutar (€73.44 formatında)
- ✅ Ürün listesi (miktar + isim + fiyat)
- ✅ Siyah butonlar (rounded)

### Bölme Ekranı
- ✅ Geri butonu (sol üst)
- ✅ "Split the bill" başlığı
- ✅ 3 seçenek (ikonlu, siyah butonlar)
- ✅ List, Users, Edit3 ikonları

### Ürün Seçimi
- ✅ Her ürün için kart
- ✅ + butonu (siyah, yuvarlak)
- ✅ - butonu (gri, yuvarlak)
- ✅ Miktar gösterimi
- ✅ Alt kısımda toplam
- ✅ Confirm butonu

## 🔧 Sorun Giderme

### Backend'e bağlanamıyor
```bash
# Backend loglarını kontrol et
cd qr-payment-backend
npm run start:dev
```

### Port değişti
Frontend şu anda **5177** portunda çalışıyor (5173-5176 doluydu).

### CORS hatası
Backend'de CORS zaten açık, sorun olmamalı.

## 📸 Beklenen Görünüm

Görsellerdeki Sunday uygulamasına çok benzer:
- Minimalist siyah-beyaz tasarım
- Büyük, okunabilir fontlar
- Yuvarlak butonlar
- Temiz, modern UI
- Mobil-uyumlu

## 🚀 Sonraki Adımlar

1. ✅ Ana ekran - TAMAMLANDI
2. ✅ Split seçenekleri - TAMAMLANDI
3. ✅ Ürün seçimi - TAMAMLANDI
4. 🚧 Eşit bölme - Yakında
5. 🚧 Özel tutar - Yakında
6. 🚧 Ödeme durumu sayfası - Yakında

## 💡 İpuçları

- Mobil cihazda test etmek için bilgisayarınızın IP'sini kullanın
- DevTools Network sekmesinden API çağrılarını izleyin
- Console'da hata varsa kontrol edin
- Backend loglarını takip edin

Başarılar! 🎉
