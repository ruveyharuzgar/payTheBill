# 🚀 Hızlı Başlangıç - 5 Dakikada Çalıştır!

## Adım 1: Projeye Git
```bash
cd qr-payment-backend
```

## Adım 2: Dependencies Yükle
```bash
npm install
```
⏱️ ~3-5 dakika sürer

## Adım 3: Docker ile MySQL ve Redis Başlat
```bash
npm run docker:dev
```

✅ Kontrol:
```bash
docker ps
```
Şunları görmelisin:
- `qr-payment-mysql-dev` (port 3306)
- `qr-payment-redis-dev` (port 6379)

## Adım 4: Database Hazırla
```bash
# Prisma client oluştur
npm run prisma:generate

# Migration çalıştır (isim sor: "initial" yaz)
npm run prisma:migrate

# Örnek data yükle
npm run prisma:seed
```

## Adım 5: Backend'i Başlat
```bash
npm run start:dev
```

✅ Başarılı! Şunları görmelisin:
```
[Nest] INFO  Database connected successfully
[Nest] INFO  Redis connected successfully
[Nest] INFO  Application is running on: http://localhost:3000/api/v1
```

## 🎉 Test Et!

### 1. Tarayıcıda Aç:
```
http://localhost:3000/api/v1/health
```

Şunu görmelisin:
```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up" },
    "redis": { "status": "up" }
  }
}
```

### 2. Swagger UI:
```
http://localhost:3000/api/docs
```

### 3. Prisma Studio (Database Browser):
Yeni terminal aç:
```bash
npm run prisma:studio
```
Otomatik açılır: http://localhost:5555

## 📊 TablePlus ile Bağlan

1. TablePlus'ı aç
2. "Create a new connection" → MySQL
3. Bilgileri gir:
   - **Host**: localhost
   - **Port**: 3306
   - **User**: root
   - **Password**: password
   - **Database**: qr_payment
4. "Connect" tıkla

✅ Tabloları göreceksin:
- `tables` (3 masa)
- `bills` (3 hesap)
- `bill_items` (ürünler)
- ve diğerleri...

## 🎯 Örnek Data

### Masa 1 - 490.50 TRY
- 2x Izgara Köfte
- 1x Çoban Salata
- 3x Ayran
- 2x Baklava

### Masa 2 - 926.50 TRY
- 3x Karışık Izgara
- 2x Mevsim Salata
- 4x Coca Cola
- 2x Künefe

### Masa 3 - 218.00 TRY (Kısmen Ödendi)
- 4x Lahmacun (2 ödendi, 2 kaldı)

## 🔧 Yararlı Komutlar

```bash
# Backend'i durdur: Ctrl+C

# Docker'ı durdur:
npm run docker:down

# Tekrar başlat:
npm run docker:dev
npm run start:dev

# Database'i sıfırla (dikkat: tüm data silinir!):
npx prisma migrate reset
npm run prisma:seed
```

## ❓ Sorun mu Var?

### "Cannot connect to MySQL"
```bash
docker restart qr-payment-mysql-dev
```

### "Port 3306 already in use"
Başka bir MySQL çalışıyor. Kapat veya farklı port kullan.

### "Prisma Client not generated"
```bash
npm run prisma:generate
```

## 📚 Detaylı Rehber

Daha fazla bilgi için:
- `SETUP_GUIDE.md` - Detaylı kurulum rehberi
- `README.md` - Proje dokümantasyonu

---

**Hazırsın! Phase 2'ye geçebiliriz! 🚀**
