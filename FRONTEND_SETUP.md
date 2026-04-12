# Frontend Kurulum ve Test Rehberi

## Hızlı Başlangıç

### 1. Bağımlılıkları Yükle

```bash
cd qr-payment-frontend
npm install
```

### 2. Ortam Değişkenlerini Ayarla

`.env` dosyası zaten oluşturuldu:
```env
VITE_API_URL=http://localhost:3000
```

### 3. Backend'i Başlat

Başka bir terminal'de:
```bash
cd qr-payment-backend
npm run start:dev
```

### 4. Frontend'i Başlat

```bash
cd qr-payment-frontend
npm run dev
```

Frontend `http://localhost:5173` adresinde çalışacak.

## Test Senaryosu

### Adım 1: QR Token Oluştur

Backend'de bir QR token oluşturun:

```bash
curl -X POST http://localhost:3000/admin/qr/generate \
  -H "Content-Type: application/json" \
  -d '{
    "billId": "YOUR_BILL_ID",
    "expiresInMinutes": 60
  }'
```

Yanıt:
```json
{
  "qrToken": "abc123...",
  "qrCodeUrl": "http://localhost:3000/qr/abc123...",
  "expiresAt": "2026-04-11T13:25:00Z"
}
```

### Adım 2: QR URL'yi Aç

Tarayıcıda şu URL'yi açın:
```
http://localhost:5173/pay/abc123...
```

### Adım 3: Ödeme Akışını Test Et

1. **Ana Ekran**: Hesap detaylarını görün
2. **Split the bill**: Bölme seçeneklerini görün
3. **Pay for your items**: Ürünleri seçin ve ödeyin
4. **Pay what's left**: Kalan tutarı ödeyin

## Ekran Akışı

```
┌─────────────────┐
│   Ana Ekran     │
│  (BillView)     │
│                 │
│ - Hesap bilgisi │
│ - Ürün listesi  │
│ - 2 buton       │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌─────────┐ ┌──────────────┐
│Pay Left │ │ Split Options│
│         │ │              │
│→Payment │ │ 3 seçenek    │
└─────────┘ └──────┬───────┘
                   │
              ┌────┴────┐
              │         │
              ▼         ▼
         ┌─────────┐ ┌──────┐
         │Pay Items│ │Others│
         │         │ │      │
         │→Payment │ │→Soon │
         └─────────┘ └──────┘
```

## Özellikler

### ✅ Tamamlanan
- QR kod okutma ve session oluşturma
- Hesap detaylarını görüntüleme
- Ürün listesi
- "Pay what's left" (Tüm hesabı öde)
- "Pay for your items" (Seçili ürünleri öde)
- Ürün seçimi (+/- butonları)
- Mobil-uyumlu tasarım
- Sunday benzeri UI

### 🚧 Yakında Eklenecek
- "Divide the bill equally" (Eşit bölme)
- "Pay a custom amount" (Özel tutar)
- Ödeme durumu takibi
- Hata yönetimi iyileştirmeleri
- Loading state'leri

## Tasarım Detayları

### Renkler
- Arka plan: `#e8e9f0` → `#f5f5f8` (gradient)
- Butonlar: Siyah (`#000`)
- Kartlar: Beyaz (`#fff`)
- Metin: Siyah ve gri tonları

### Tipografi
- Başlıklar: 24-48px, bold
- Butonlar: 16px, semi-bold
- Ürünler: 15px

### Bileşenler
- Border radius: 12-25px
- Padding: 16-20px
- Gölgeler: Hafif (0 2px 8px rgba(0,0,0,0.08))

## Sorun Giderme

### Backend'e bağlanamıyor
- Backend'in çalıştığından emin olun: `http://localhost:3000`
- CORS ayarlarını kontrol edin
- `.env` dosyasındaki `VITE_API_URL` doğru mu?

### QR token geçersiz
- Token'ın süresi dolmuş olabilir
- Yeni bir token oluşturun
- Bill ID'nin doğru olduğundan emin olun

### Ödeme başlatılamıyor
- Session token'ın geçerli olduğundan emin olun
- Backend loglarını kontrol edin
- Network sekmesinde API yanıtlarını inceleyin

## Geliştirme İpuçları

### Hot Reload
Vite otomatik olarak değişiklikleri algılar. Dosyaları kaydettiğinizde sayfa otomatik yenilenir.

### TypeScript Hataları
```bash
npm run build
```
komutu ile type check yapabilirsiniz.

### Stil Değişiklikleri
Her component'in kendi CSS dosyası var:
- `BillView.css`
- `SplitOptions.css`
- `ItemSelection.css`

### API Test
Browser DevTools → Network sekmesinden API çağrılarını izleyebilirsiniz.

## Mobil Test

### Chrome DevTools
1. F12 ile DevTools'u açın
2. Toggle device toolbar (Ctrl+Shift+M)
3. iPhone veya Android cihaz seçin
4. Responsive test yapın

### Gerçek Cihaz
1. Bilgisayarınızın IP adresini bulun
2. Frontend'i başlatın
3. Mobil cihazdan `http://YOUR_IP:5173/pay/TOKEN` adresini açın

## Sonraki Adımlar

1. Eşit bölme özelliğini ekleyin
2. Özel tutar özelliğini ekleyin
3. Ödeme durumu sayfası oluşturun
4. Hata mesajlarını iyileştirin
5. Loading animasyonları ekleyin
6. Unit testler yazın
