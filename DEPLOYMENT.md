# Production Deployment Rehberi

## Backend Deployment

### 1. Payment Gateway Entegrasyonu

Gerçek ödeme sağlayıcısı seçin:
- **iyzico** (Türkiye)
- **PayTR** (Türkiye)
- **Stripe** (Global)

\`\`\`bash
# Örnek: iyzico için
npm install iyzipay
\`\`\`

\`backend/src/services/paymentService.js\` dosyasını gerçek API ile güncelleyin.

### 2. Veritabanı

PostgreSQL veya MongoDB kurulumu:

\`\`\`sql
-- PostgreSQL Schema
CREATE TABLE bills (
  id VARCHAR(50) PRIMARY KEY,
  table_number INTEGER,
  items JSONB,
  total DECIMAL(10,2),
  tax DECIMAL(10,2),
  grand_total DECIMAL(10,2),
  status VARCHAR(20),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE transactions (
  id VARCHAR(50) PRIMARY KEY,
  bill_id VARCHAR(50) REFERENCES bills(id),
  amount DECIMAL(10,2),
  status VARCHAR(20),
  payment_method VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);
\`\`\`

### 3. Güvenlik

\`\`\`bash
npm install helmet express-rate-limit
\`\`\`

\`backend/src/server.js\` güncellemesi:

\`\`\`javascript
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

app.use(helmet());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use('/api/', limiter);
\`\`\`

### 4. HTTPS

Let's Encrypt ile SSL sertifikası:

\`\`\`bash
sudo certbot --nginx -d yourdomain.com
\`\`\`

### 5. Deploy (Örnek: DigitalOcean)

\`\`\`bash
# PM2 ile production
npm install -g pm2
pm2 start src/server.js --name payment-api
pm2 startup
pm2 save
\`\`\`

## Mobile Deployment

### 1. API URL Güncelleme

\`mobile/src/config/api.js\`:

\`\`\`javascript
const API_BASE_URL = 'https://api.yourdomain.com/api';
\`\`\`

### 2. App Store (iOS)

\`\`\`bash
# Build
expo build:ios

# Apple Developer hesabı gerekli
# App Store Connect'e yükleyin
\`\`\`

### 3. Play Store (Android)

\`\`\`bash
# Build
expo build:android

# Google Play Console'a yükleyin
\`\`\`

### 4. Over-the-Air Updates

\`\`\`bash
# Expo OTA updates
expo publish
\`\`\`

## Monitoring

### Backend Monitoring

\`\`\`bash
# PM2 monitoring
pm2 monit

# Logs
pm2 logs payment-api
\`\`\`

### Error Tracking

Sentry entegrasyonu:

\`\`\`bash
npm install @sentry/node
\`\`\`

## Backup

\`\`\`bash
# PostgreSQL backup
pg_dump -U username dbname > backup.sql

# Automated daily backup
0 2 * * * pg_dump -U username dbname > /backups/$(date +\%Y\%m\%d).sql
\`\`\`

## Checklist

- [ ] Payment gateway API anahtarları eklendi
- [ ] Veritabanı kuruldu ve migrate edildi
- [ ] HTTPS sertifikası kuruldu
- [ ] Rate limiting aktif
- [ ] Error tracking (Sentry) kuruldu
- [ ] Backup sistemi kuruldu
- [ ] Monitoring aktif
- [ ] Mobile app store'lara yüklendi
- [ ] PCI-DSS compliance kontrol edildi
- [ ] Load testing yapıldı
