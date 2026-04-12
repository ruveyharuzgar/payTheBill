# QR Payment Frontend

Sunday tarzı QR kod ile ödeme sistemi frontend uygulaması.

## Özellikler

- 📱 Mobil-öncelikli tasarım
- 🎨 Sunday uygulamasına benzer modern UI
- 💳 Çoklu ödeme seçenekleri:
  - Tüm hesabı öde
  - Hesabı böl
  - Kendi ürünlerini öde
  - Eşit böl
  - Özel tutar öde
- ⚡ React + TypeScript + Vite
- 🔒 Güvenli session yönetimi

## Kurulum

```bash
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm run dev

# Production build
npm run build
```

## Ortam Değişkenleri

`.env` dosyası oluşturun:

```env
VITE_API_URL=http://localhost:3000
```

## Kullanım

1. Backend'i başlatın (qr-payment-backend)
2. Frontend'i başlatın: `npm run dev`
3. QR kod oluşturun (backend admin endpoint'i ile)
4. Tarayıcıda QR kodu okutun veya URL'yi açın: `http://localhost:5173/pay/{qrToken}`

## Proje Yapısı

```
src/
├── components/          # React bileşenleri
│   ├── BillView.tsx    # Ana hesap görünümü
│   ├── SplitOptions.tsx # Bölme seçenekleri
│   └── ItemSelection.tsx # Ürün seçimi
├── services/           # API servisleri
│   └── api.ts         # Backend API çağrıları
├── types/             # TypeScript tipleri
│   └── index.ts
├── App.tsx            # Ana uygulama
└── main.tsx          # Giriş noktası
```

## Ekran Görüntüleri

### Ana Hesap Ekranı
- Restoran bilgisi ve fotoğraf
- Hesap detayları ve ürünler
- "Split the bill" ve "Pay what's left" butonları

### Bölme Seçenekleri
- Pay for your items (Kendi ürünlerini öde)
- Divide the bill equally (Eşit böl)
- Pay a custom amount (Özel tutar)

### Ürün Seçimi
- Her ürün için + / - butonları
- Gerçek zamanlı toplam hesaplama
- Confirm butonu ile ödemeye geç

## Teknolojiler

- React 19
- TypeScript 6
- Vite 8
- React Router 7
- Axios
- Lucide React (ikonlar)

## API Entegrasyonu

Frontend, backend'in şu endpoint'lerini kullanır:

- `POST /qr/scan` - QR kod okutma ve session oluşturma
- `GET /bills/session` - Hesap detaylarını getirme
- `POST /payments/initiate` - Ödeme başlatma
- `GET /payments/:id/status` - Ödeme durumu sorgulama

## Geliştirme

```bash
# Lint kontrolü
npm run lint

# Type check
npm run build
```

## Notlar

- Mobil cihazlarda test edilmesi önerilir
- Backend'in çalışır durumda olması gerekir
- QR token'lar backend tarafından oluşturulur
