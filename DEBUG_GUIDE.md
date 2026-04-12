# Debug Rehberi - QR Payment System

## VS Code Debug Kurulumu ✅

Debug konfigürasyonu hazır! Artık kod satırlarında breakpoint koyup debug yapabilirsin.

## Backend Debug (NestJS)

### Yöntem 1: Attach Mode (Önerilen)

1. **Backend'i debug modunda başlat:**
   ```bash
   cd qr-payment-backend
   npm run start:debug
   ```

2. **VS Code'da Debug panelini aç:**
   - Sol tarafta Debug ikonuna tıkla (böcek ikonu)
   - Veya `Cmd+Shift+D` (Mac) / `Ctrl+Shift+D` (Windows)

3. **"Debug NestJS Backend" seç ve başlat:**
   - Yeşil play butonuna tıkla
   - Veya `F5` tuşuna bas

4. **Breakpoint koy:**
   - Kod satırının soluna tıkla (kırmızı nokta çıkar)
   - Örnek yerler:
     - `qr-payment-backend/src/modules/payment/controllers/payment.controller.ts` - Line 35 (initiatePayment)
     - `qr-payment-backend/src/modules/payment/services/payment.service.ts` - Line 32 (initiatePayment)
     - `qr-payment-backend/src/modules/payment/services/payment-orchestrator.service.ts` - Line 50

5. **Frontend'den istek gönder:**
   - Tarayıcıda ödeme yap
   - Kod breakpoint'te duracak!

### Yöntem 2: Launch Mode

1. **VS Code Debug panelinde "Debug NestJS (Launch)" seç**
2. **F5 ile başlat** - Backend otomatik başlayacak
3. **Breakpoint koy ve test et**

## Frontend Debug (React)

### Chrome DevTools ile Debug

1. **Frontend'i başlat:**
   ```bash
   cd qr-payment-frontend
   npm run dev
   ```

2. **Chrome'da aç:**
   ```
   http://localhost:5173
   ```

3. **Chrome DevTools aç:**
   - `F12` veya `Cmd+Option+I` (Mac)
   - Sources tab'ına git
   - `src` klasöründen dosyaları bul
   - Breakpoint koy

### VS Code ile Frontend Debug

1. **"Debug React Frontend" seç**
2. **F5 ile başlat** - Chrome otomatik açılacak
3. **VS Code'da breakpoint koy:**
   - `qr-payment-frontend/src/App.tsx`
   - `qr-payment-frontend/src/services/api.ts`

## Full Stack Debug

**Her iki tarafı birden debug et:**

1. **"Debug Full Stack" seç**
2. **F5 ile başlat**
3. **Hem backend hem frontend debug edilebilir!**

## Debug Komutları

Kod breakpoint'te dururken:

- **F5** - Continue (devam et)
- **F10** - Step Over (bir sonraki satıra geç)
- **F11** - Step Into (fonksiyonun içine gir)
- **Shift+F11** - Step Out (fonksiyondan çık)
- **Cmd+Shift+F5** - Restart
- **Shift+F5** - Stop

## Breakpoint Türleri

### Normal Breakpoint
- Satır numarasına tıkla
- Kod o satıra gelince durur

### Conditional Breakpoint
- Breakpoint'e sağ tıkla → "Edit Breakpoint"
- Koşul yaz: `amount > 100`
- Sadece koşul sağlanırsa durur

### Logpoint
- Breakpoint'e sağ tıkla → "Edit Breakpoint" → "Logpoint"
- Mesaj yaz: `Payment amount: {amount}`
- Kod durmaz, sadece log basar

## Örnek Debug Senaryosu

### Ödeme İşlemini Debug Et

1. **Backend'i debug modunda başlat:**
   ```bash
   cd qr-payment-backend
   npm run start:debug
   ```

2. **VS Code'da breakpoint koy:**
   ```typescript
   // qr-payment-backend/src/modules/payment/controllers/payment.controller.ts
   async initiatePayment(...) {
     // Buraya breakpoint koy (Line 35)
     if (!idempotencyKey) {
       throw new ValidationException('X-Idempotency-Key header is required');
     }
   ```

3. **Debug'ı başlat:**
   - Debug panelinde "Debug NestJS Backend" seç
   - F5'e bas

4. **Frontend'den ödeme yap:**
   - Tarayıcıda `http://localhost:5173/pay/{token}` aç
   - "Kalan Tutarı Öde" butonuna tıkla

5. **Kod breakpoint'te duracak!**
   - Sol panelde değişkenleri gör
   - `dto`, `session`, `idempotencyKey` değerlerini incele
   - F10 ile adım adım ilerle

6. **Değişkenleri incele:**
   - **Variables** panelinde tüm değişkenler görünür
   - **Watch** paneline expression ekle: `dto.amount`
   - **Call Stack** ile fonksiyon çağrı zincirini gör

## Debug Console

Debug sırasında kod çalıştır:

```javascript
// Debug Console'da (alt panel)
dto.amount
> "302.10"

MonetaryUtil.toDecimal(dto.amount)
> Decimal { ... }

bill.grandTotal
> 302.10
```

## Logları İzle

Terminal'de backend logları görünür:
```json
{
  "context": "PaymentService",
  "level": "info",
  "message": "Payment initiated",
  "billId": "...",
  "amount": "302.10"
}
```

## Sorun Giderme

### Debug bağlanamıyor?

1. **Port 9229 kullanımda mı kontrol et:**
   ```bash
   lsof -ti:9229 | xargs kill -9
   ```

2. **Backend'i debug modunda yeniden başlat:**
   ```bash
   npm run start:debug
   ```

3. **VS Code'da "Restart" yap**

### Breakpoint çalışmıyor?

1. **Source maps aktif mi kontrol et:**
   - `qr-payment-backend/tsconfig.json` → `"sourceMap": true`

2. **Kodu yeniden derle:**
   ```bash
   npm run build
   ```

3. **Breakpoint'i sil ve tekrar koy**

### Frontend breakpoint çalışmıyor?

1. **Vite config'de sourcemap aktif mi:**
   ```typescript
   // vite.config.ts
   export default defineConfig({
     build: {
       sourcemap: true
     }
   })
   ```

2. **Chrome DevTools kullan** (daha stabil)

## Faydalı Debug Noktaları

### Backend
```typescript
// Payment initiation
qr-payment-backend/src/modules/payment/controllers/payment.controller.ts:35

// Payment processing
qr-payment-backend/src/modules/payment/services/payment-orchestrator.service.ts:50

// Strategy calculation
qr-payment-backend/src/modules/payment/domain/payment-types/remaining-balance.strategy.ts:25

// Database operations
qr-payment-backend/src/modules/payment/repositories/payment.repository.ts:20
```

### Frontend
```typescript
// Payment request
qr-payment-frontend/src/services/api.ts:45

// Payment handlers
qr-payment-frontend/src/App.tsx:50 (handlePayRemaining)
qr-payment-frontend/src/App.tsx:70 (handleDivideConfirm)
```

## Tips

1. **Conditional breakpoint kullan** - Sadece belirli durumlarda dur
2. **Watch expressions ekle** - Önemli değişkenleri takip et
3. **Call stack'i incele** - Fonksiyon çağrı zincirini anla
4. **Debug console'da kod çalıştır** - Değişkenleri test et
5. **Logpoint kullan** - Kodu durdurmadan log bas

## Hızlı Başlangıç

```bash
# Terminal 1: Backend debug mode
cd qr-payment-backend
npm run start:debug

# Terminal 2: Frontend
cd qr-payment-frontend
npm run dev

# VS Code: F5 → "Debug NestJS Backend"
# Breakpoint koy ve test et!
```

Artık profesyonel debug yapabilirsin! 🐛🔍
