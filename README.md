# QR Kod ile Ödeme Sistemi

Modern, production-ready QR kod tabanlı restoran ödeme uygulaması.

## Özellikler

- 📱 QR kod okutma ile hesap görüntüleme
- 💳 Güvenli kart ile ödeme
- ✂️ Hesabı bölme (split payment)
- ✅ Seçili ürünleri ödeme
- 🏦 Gerçek zamanlı banka entegrasyonu simülasyonu
- 🎨 Modern ve kullanıcı dostu arayüz

## Teknoloji Stack

### Backend
- Node.js + Express
- RESTful API
- Payment Gateway entegrasyonu

### Mobile
- React Native + Expo
- React Navigation
- React Native Paper (Material Design)
- Expo Camera (QR Scanner)

## Kurulum

### Backend

\`\`\`bash
cd backend
npm install
cp .env.example .env
npm start
\`\`\`

Backend http://localhost:3000 adresinde çalışacak.

### Mobile

\`\`\`bash
cd mobile
npm install
npx expo start
\`\`\`

Expo Go uygulaması ile QR kodu okutarak test edebilirsiniz.

## Test

### QR Kodlar
- \`QR123456\` - Masa 12 hesabı (621.30 ₺)
- \`QR789012\` - Masa 5 hesabı (212.55 ₺)

### Test Kartları
- Başarılı: \`4242 4242 4242 4242\`
- Başarısız: Diğer tüm kartlar

CVV: Herhangi 3-4 haneli sayı
Son Kullanma: Gelecek tarih (örn: 12/25)

## API Endpoints

### POST /api/bills/scan
QR kod ile hesap bilgisi al
\`\`\`json
{
  "qrCode": "QR123456"
}
\`\`\`

### POST /api/payments/process
Ödeme işlemi
\`\`\`json
{
  "billId": "BILL-001",
  "amount": 621.30,
  "cardDetails": {
    "cardNumber": "4242424242424242",
    "cardHolder": "AD SOYAD",
    "expiryDate": "12/25",
    "cvv": "123"
  },
  "selectedItems": [1, 2, 3]
}
\`\`\`

## Production Deployment

### Backend
1. Gerçek payment gateway API anahtarlarını .env'e ekleyin
2. Veritabanı bağlantısı yapın (PostgreSQL/MongoDB)
3. HTTPS sertifikası ekleyin
4. Rate limiting ve güvenlik middleware'leri ekleyin

### Mobile
1. app.json'da bundle identifier'ları güncelleyin
2. API_BASE_URL'i production URL ile değiştirin
3. \`expo build:android\` veya \`expo build:ios\` ile build alın
4. App Store / Play Store'a yükleyin

## Güvenlik

- Kart bilgileri asla loglanmaz
- PCI-DSS uyumlu payment gateway kullanılmalı
- HTTPS zorunlu
- Input validasyonu her katmanda yapılır
- Rate limiting uygulanmalı

## Lisans

MIT
