# QR Payment Backend - Kurulum ve Test Rehberi

## 📋 Gereksinimler

- Node.js 20.x veya üzeri
- Docker Desktop (MySQL ve Redis için)
- TablePlus (veya başka bir MySQL client)
- Terminal/Command Line

## 🚀 Adım Adım Kurulum

### 1. Projeye Git

```bash
cd qr-payment-backend
```

### 2. Dependencies Yükle

```bash
npm install
```

Bu komut tüm gerekli paketleri yükler (~5 dakika sürebilir).

### 3. Docker ile MySQL ve Redis Başlat

```bash
npm run docker:dev
```

Bu komut:
- MySQL 8.0 container'ı başlatır (port 3306)
- Redis 7 container'ı başlatır (port 6379)
- Otomatik olarak `qr_payment` database'ini oluşturur

**Kontrol:**
```bash
docker ps
```

Çıktıda şunları görmelisiniz:
- `qr-payment-mysql-dev` (port 3306)
- `qr-payment-redis-dev` (port 6379)

### 4. TablePlus ile MySQL'e Bağlan

#### TablePlus Bağlantı Ayarları:

1. TablePlus'ı aç
2. "Create a new connection" tıkla
3. MySQL seç
4. Şu bilgileri gir:

```
Name: QR Payment Local
Host: localhost
Port: 3306
User: root
Password: password
Database: qr_payment
```

5. "Test" butonuna tıkla → Başarılı olmalı
6. "Connect" tıkla

Şimdi TablePlus'ta `qr_payment` database'ini görebilirsin (henüz tablo yok).

### 5. Prisma Client Oluştur

```bash
npm run prisma:generate
```

Bu komut Prisma client'ı oluşturur (TypeScript type'ları ile).

### 6. Database Migration Çalıştır

```bash
npm run prisma:migrate
```

Bir migration ismi sor, örneğin: `initial`

Bu komut:
- Tüm tabloları oluşturur
- Migration history'yi kaydeder

**TablePlus'ta Kontrol:**
- TablePlus'ı refresh et (Cmd+R veya F5)
- Şu tabloları görmelisin:
  - `tables`
  - `bills`
  - `bill_items`
  - `payments`
  - `payment_attempts`
  - `payment_allocations`
  - `customer_sessions`
  - `idempotency_records`
  - `webhook_events`
  - `audit_logs`
  - `_prisma_migrations`

### 7. Seed Data Yükle

```bash
npm run prisma:seed
```

Bu komut örnek data ekler:
- 3 masa
- 3 hesap (bill)
- Her hesapta ürünler

**TablePlus'ta Kontrol:**
- `tables` tablosuna git → 3 masa göreceksin
- `bills` tablosuna git → 3 hesap göreceksin
- `bill_items` tablosuna git → Ürünleri göreceksin

### 8. Backend'i Başlat

```bash
npm run start:dev
```

Çıktıda şunları görmelisin:
```
[Nest] INFO  Database connected successfully
[Nest] INFO  Redis connected successfully
[Nest] INFO  Application is running on: http://localhost:3000/api/v1
[Nest] INFO  Swagger documentation available at /api/docs
```

## 🧪 Test Etme

### 1. Health Check

Tarayıcıda aç:
```
http://localhost:3000/api/v1/health
```

Şu response'u görmelisin:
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

### 2. Swagger UI

Tarayıcıda aç:
```
http://localhost:3000/api/docs
```

API documentation'ı göreceksin.

### 3. Prisma Studio (Visual Database Browser)

Yeni bir terminal aç:
```bash
npm run prisma:studio
```

Tarayıcıda otomatik açılır:
```
http://localhost:5555
```

Burada:
- Tüm tabloları görebilirsin
- Data'yı görsel olarak düzenleyebilirsin
- Filtreleme yapabilirsin

### 4. TablePlus ile Data Kontrol

TablePlus'ta:

**Tables tablosu:**
```sql
SELECT * FROM tables;
```

Çıktı:
- Table 1, 2, 3 göreceksin
- Her birinin `qrSecret` değeri var

**Bills tablosu:**
```sql
SELECT * FROM bills;
```

Çıktı:
- 3 hesap
- Status: OPEN veya PARTIALLY_PAID
- Grand total değerleri

**Bill Items tablosu:**
```sql
SELECT 
  bi.name,
  bi.quantity,
  bi.unitPrice,
  bi.total,
  b.id as billId
FROM bill_items bi
JOIN bills b ON bi.billId = b.id
ORDER BY b.id, bi.name;
```

Tüm ürünleri hesaplarıyla göreceksin.

## 📊 Örnek Data

### Masa 1 - Hesap 1 (490.50 TRY)
- 2x Izgara Köfte (120.00 TRY)
- 1x Çoban Salata (65.00 TRY)
- 3x Ayran (25.00 TRY)
- 2x Baklava (85.00 TRY)

### Masa 2 - Hesap 2 (926.50 TRY)
- 3x Karışık Izgara (180.00 TRY)
- 2x Mevsim Salata (55.00 TRY)
- 4x Coca Cola (30.00 TRY)
- 2x Künefe (90.00 TRY)

### Masa 3 - Hesap 3 (218.00 TRY - Kısmen Ödendi)
- 4x Lahmacun (50.00 TRY)
- 2 adedi ödendi, 2 adedi kaldı

## 🔧 Yararlı Komutlar

### Backend Komutları

```bash
# Development mode (auto-reload)
npm run start:dev

# Production build
npm run build

# Production mode
npm run start:prod

# Linting
npm run lint

# Format code
npm run format
```

### Database Komutları

```bash
# Prisma Studio (visual editor)
npm run prisma:studio

# Generate Prisma client
npm run prisma:generate

# Create new migration
npx prisma migrate dev --name migration_name

# Reset database (DANGER: deletes all data!)
npx prisma migrate reset

# Seed data again
npm run prisma:seed
```

### Docker Komutları

```bash
# Start infrastructure
npm run docker:dev

# Stop infrastructure
npm run docker:down

# View logs
docker logs qr-payment-mysql-dev
docker logs qr-payment-redis-dev

# Restart containers
docker restart qr-payment-mysql-dev
docker restart qr-payment-redis-dev
```

## 🐛 Sorun Giderme

### Problem: "Cannot connect to MySQL"

**Çözüm:**
```bash
# Docker container'ları kontrol et
docker ps

# MySQL container çalışıyor mu?
docker logs qr-payment-mysql-dev

# Yeniden başlat
docker restart qr-payment-mysql-dev
```

### Problem: "Port 3306 already in use"

**Çözüm:**
Başka bir MySQL instance çalışıyor. Kapat veya docker-compose.dev.yml'de portu değiştir:
```yaml
ports:
  - '3307:3306'  # 3307 kullan
```

Sonra .env'de:
```
DATABASE_URL=mysql://root:password@localhost:3307/qr_payment
```

### Problem: "Prisma Client not generated"

**Çözüm:**
```bash
npm run prisma:generate
```

### Problem: "Migration failed"

**Çözüm:**
```bash
# Database'i sıfırla (dikkat: tüm data silinir!)
npx prisma migrate reset

# Seed data'yı tekrar yükle
npm run prisma:seed
```

### Problem: "Redis connection failed"

**Çözüm:**
```bash
# Redis container'ı kontrol et
docker ps | grep redis

# Yeniden başlat
docker restart qr-payment-redis-dev
```

## 📱 API Test Örnekleri (Postman/Insomnia)

### Health Check

```http
GET http://localhost:3000/api/v1/health
```

### Readiness Check

```http
GET http://localhost:3000/api/v1/health/ready
```

Response:
```json
{
  "status": "ready"
}
```

### Liveness Check

```http
GET http://localhost:3000/api/v1/health/live
```

Response:
```json
{
  "status": "alive"
}
```

## 🎯 Sonraki Adımlar

Phase 1 tamamlandı! Şimdi:

1. ✅ MySQL çalışıyor
2. ✅ Redis çalışıyor
3. ✅ Backend çalışıyor
4. ✅ Seed data yüklendi
5. ✅ Health check'ler başarılı

**Phase 2'ye hazırsın!**

Phase 2'de:
- QR token generation
- Customer session management
- Bill viewing endpoints
- Payment endpoints

eklenecek.

## 💡 İpuçları

1. **TablePlus'ta SQL çalıştır:**
   - Cmd+E (Mac) veya Ctrl+E (Windows)
   - SQL yaz ve çalıştır

2. **Prisma Studio kullan:**
   - Daha kolay data görüntüleme
   - Visual editing
   - Relationship'leri görebilirsin

3. **Swagger UI kullan:**
   - API'yi test etmek için
   - Request/response örnekleri
   - Try it out butonu

4. **Logs'ları takip et:**
   - Backend terminal'de structured JSON logs
   - Hataları kolayca görebilirsin

5. **Hot reload:**
   - Kod değiştirdiğinde otomatik restart
   - Hızlı development

## 📞 Yardım

Sorun yaşarsan:
1. Terminal'deki error mesajını oku
2. Docker container'ları kontrol et: `docker ps`
3. TablePlus'ta database'e bağlanabildiğini kontrol et
4. Health endpoint'i kontrol et
5. Bu rehberdeki "Sorun Giderme" bölümüne bak

---

**Başarılar! 🚀**
