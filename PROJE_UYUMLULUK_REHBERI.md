# QR Ödeme Sistemi - Proje Uyumluluk Rehberi

## 📋 İçindekiler

1. [Güvenlik Kontrol Listesi](#güvenlik-kontrol-listesi)
2. [Finansal İşlem Kuralları](#finansal-işlem-kuralları)
3. [Kodlama Standartları](#kodlama-standartları)
4. [Mimari ve Tasarım](#mimari-ve-tasarım)
5. [Test Gereksinimleri](#test-gereksinimleri)
6. [Deployment ve Operasyon](#deployment-ve-operasyon)

---

## 🔒 Güvenlik Kontrol Listesi

### 1. Giriş Doğrulama (Input Validation)

#### ✅ Uygulanmış Kontroller

**DTO Validasyonu:**
```typescript
// qr-payment-backend/src/modules/payment/dto/initiate-payment.dto.ts
import { IsUUID, IsEnum, IsDecimal, IsOptional, IsArray } from 'class-validator';

export class InitiatePaymentDto {
  @IsUUID()
  billId: string;

  @IsEnum(PaymentType)
  type: PaymentType;

  @IsDecimal({ decimal_digits: '2' })
  amount: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  selectedItemIds?: string[];
}
```

**Zorunlu Validasyonlar:**
- ✅ Tüm DTO'lar class-validator ile doğrulanıyor
- ✅ UUID formatı kontrol ediliyor
- ✅ Tutarlar pozitif ve makul aralıkta
- ✅ Tarihler geçmişte değil (son kullanma için)
- ✅ Enum değerleri doğrulanıyor
- ✅ Beklenmeyen alanlar reddediliyor


### 2. Kimlik Doğrulama ve Yetkilendirme

#### ✅ Uygulanmış Güvenlik

**QR Token Güvenliği:**
```typescript
// qr-payment-backend/src/modules/qr/services/qr.service.ts
import * as jwt from 'jsonwebtoken';

generateQRToken(tableId: string): string {
  const payload = {
    tableId,
    type: 'qr-access',
    iat: Date.now()
  };
  
  return jwt.sign(payload, this.configService.get('QR_TOKEN_SECRET'), {
    expiresIn: this.configService.get('QR_TOKEN_EXPIRATION')
  });
}
```

**Session Token Güvenliği:**
```typescript
// qr-payment-backend/src/modules/session/guards/session.guard.ts
@Injectable()
export class SessionGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);
    
    // Token doğrulama
    const session = await this.sessionService.validateToken(token);
    
    // Süre kontrolü
    if (session.expiresAt < new Date()) {
      throw new UnauthorizedException('Session expired');
    }
    
    request.session = session;
    return true;
  }
}
```

**Zorunlu Kontroller:**
- ✅ QR token secret ile imzalanıyor
- ✅ QR token süresi zorlanıyor
- ✅ Session token her istekte doğrulanıyor
- ✅ Session süresi zorlanıyor
- ✅ Admin endpoint'leri JWT ile korunuyor
- ✅ Rol tabanlı erişim kontrolü
- ✅ Webhook imza doğrulaması
- ✅ İç endpoint'ler için API key


### 3. Veri Koruma

#### ✅ Uygulanmış Korumalar

**Hassas Veri Maskeleme:**
```typescript
// qr-payment-backend/src/common/utils/mask-sensitive-data.ts
export function maskSensitiveData(data: any): any {
  const sensitiveFields = [
    'cardNumber', 'cvv', 'password', 'apiKey', 
    'token', 'secret', 'authorization'
  ];
  
  if (typeof data === 'object' && data !== null) {
    const masked = { ...data };
    
    for (const key of Object.keys(masked)) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        if (key === 'cardNumber' && typeof masked[key] === 'string') {
          masked[key] = `****${masked[key].slice(-4)}`;
        } else {
          masked[key] = '***MASKED***';
        }
      } else if (typeof masked[key] === 'object') {
        masked[key] = maskSensitiveData(masked[key]);
      }
    }
    
    return masked;
  }
  
  return data;
}
```

**Güvenlik Kontrolleri:**
- ✅ Ham kart verisi saklanmıyor
- ✅ PCI DSS uyumluluğu
- ✅ Hassas veriler loglarda maskeleniyor
- ✅ Secretlar environment variable'larda
- ✅ Veritabanı kimlik bilgileri şifreli
- ✅ TLS/HTTPS zorunlu
- ✅ Güvenli cookie ayarları
- ✅ CORS düzgün yapılandırılmış

**CORS Yapılandırması:**
```typescript
// qr-payment-backend/src/main.ts
app.enableCors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-Token']
});
```


### 4. Rate Limiting (Hız Sınırlama)

#### ✅ Uygulanmış Limitler

**Global Rate Limit:**
```typescript
// qr-payment-backend/src/app.module.ts
ThrottlerModule.forRoot([
  {
    name: 'global',
    ttl: 900000, // 15 dakika
    limit: 100,  // IP başına 100 istek
  },
  {
    name: 'payment',
    ttl: 900000, // 15 dakika
    limit: 5,    // Session başına 5 ödeme
  }
])
```

**Endpoint Bazlı Limitler:**
```typescript
// qr-payment-backend/src/modules/payment/controllers/payment.controller.ts
@Controller('payments')
export class PaymentController {
  
  @Post('initiate')
  @Throttle({ payment: { limit: 5, ttl: 900000 } })
  async initiatePayment(@Body() dto: InitiatePaymentDto) {
    return this.paymentService.initiatePayment(dto);
  }
}
```

**Zorunlu Limitler:**
- ✅ Global rate limit: 100 istek/15dk per IP
- ✅ Session rate limit: 50 istek/15dk
- ✅ Payment rate limit: 5 istek/15dk per session
- ✅ Webhook rate limit: 1000 istek/dk
- ✅ Brute force koruması
- ✅ DDoS önleme


### 5. SQL Injection Önleme

#### ✅ Uygulanmış Korumalar

**Prisma ORM Kullanımı:**
```typescript
// ✅ DOĞRU - Prisma ORM kullanımı
async findPaymentById(id: string): Promise<Payment> {
  return this.prisma.payment.findUnique({
    where: { id },
    include: {
      bill: true,
      allocations: true
    }
  });
}

// ❌ YANLIŞ - Ham SQL sorgusu (ASLA YAPMAYIN)
async findPaymentById(id: string): Promise<Payment> {
  return this.prisma.$queryRaw`SELECT * FROM payments WHERE id = ${id}`;
}
```

**Güvenlik Kuralları:**
- ✅ Sadece Prisma ORM kullanılıyor
- ✅ Ham SQL sorguları yok
- ✅ Sadece parametreli sorgular
- ✅ DB sorgularından önce input validasyonu

### 6. XSS Önleme

#### ✅ Uygulanmış Korumalar

**Input Sanitization:**
```typescript
// qr-payment-backend/src/common/pipes/sanitize.pipe.ts
import { PipeTransform, Injectable } from '@nestjs/common';

@Injectable()
export class SanitizePipe implements PipeTransform {
  transform(value: any) {
    if (typeof value === 'string') {
      return value
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
    }
    return value;
  }
}
```

**Güvenlik Başlıkları:**
```typescript
// qr-payment-backend/src/main.ts
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
}));
```

**Zorunlu Kontroller:**
- ✅ Tüm kullanıcı girdileri sanitize ediliyor
- ✅ Content-Type başlıkları doğru ayarlanmış
- ✅ CSP başlıkları yapılandırılmış
- ✅ eval() veya Function() constructor kullanılmıyor
- ✅ Çıktılar response'larda escape ediliyor


### 7. Loglama Güvenliği

#### ❌ ASLA LOGLAMA

Aşağıdaki bilgiler hiçbir zaman loglanmamalıdır:
- Kart numaraları
- CVV kodları
- Şifreler
- API anahtarları
- Session token'ları (tam hali)
- Kişisel kimlik numaraları

#### ✅ DAIMA MASKELE

```typescript
// ✅ DOĞRU - Hassas veri maskeleme
this.logger.info('Ödeme başlatıldı', {
  paymentId,
  billId,
  cardLast4: '4242',
  amount: '100.00',
  currency: 'TRY'
});

// ❌ YANLIŞ - Hassas veri loglama
this.logger.info('Ödeme başlatıldı', {
  cardNumber: '4242424242424242',
  cvv: '123',
  cardHolder: 'Ahmet Yılmaz'
});
```

**Logger Yapılandırması:**
```typescript
// qr-payment-backend/src/logger/logger.service.ts
import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';
import { maskSensitiveData } from '../common/utils/mask-sensitive-data';

@Injectable()
export class LoggerService implements NestLoggerService {
  private logger: winston.Logger;

  constructor() {
    this.logger = winston.createLogger({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'error.log', level: 'error' }),
        new winston.transports.File({ filename: 'combined.log' })
      ]
    });
  }

  log(message: string, context?: any) {
    this.logger.info(message, maskSensitiveData(context));
  }

  error(message: string, trace?: string, context?: any) {
    this.logger.error(message, {
      trace,
      ...maskSensitiveData(context)
    });
  }
}
```

---

## 💰 Finansal İşlem Kuralları

### 1. Temel Prensipler

#### Para Kutsaldır
- Her kuruş önemlidir
- Yuvarlama hatası olmaz
- Her şey denetlenir (audit)
- Idempotency zorunludur

#### Atomiklik (Atomicity)
- Finansal işlemler atomiktir
- Ya hep ya hiç
- Kısmi durumlar olmaz
- Hata durumunda rollback

#### Tutarlılık (Consistency)
- Bakiye her zaman doğru
- Negatif bakiye olmaz
- Fazla ödeme olmaz
- State machine zorlanır

#### İzolasyon (Isolation)
- Eşzamanlı işlemler izole
- Kilitleme mekanizmaları mevcut
- Race condition önlenir
- Kritik işlemler için serializable transaction

#### Dayanıklılık (Durability)
- Tüm işlemler kalıcılaştırılır
- Audit trail eksiksiz
- Kurtarma mümkün
- Veri kaybı olmaz


### 2. Para Hesaplamaları

#### ✅ Decimal Kütüphanesi Kullanımı

```typescript
import { Decimal } from 'decimal.js';

// ✅ DOĞRU - Decimal kullanımı
const subtotal = new Decimal('100.50');
const tax = new Decimal('25.30');
const taxRate = new Decimal('1.09');
const total = subtotal.plus(tax).times(taxRate);

console.log(total.toFixed(2)); // "137.12"

// ❌ YANLIŞ - Float aritmetiği
const total = (100.50 + 25.30) * 1.09; // 137.11999999999998
```

#### Yuvarlama Kuralları

```typescript
// qr-payment-backend/src/common/utils/decimal-helper.ts
import { Decimal } from 'decimal.js';

export class DecimalHelper {
  // TRY için her zaman 2 ondalık basamağa yuvarla
  static roundTRY(amount: Decimal): Decimal {
    return amount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }

  // Eşit bölme - son kişi kalanı alır
  static splitEqually(total: Decimal, count: number): Decimal[] {
    const perPerson = total.dividedBy(count).toDecimalPlaces(2, Decimal.ROUND_DOWN);
    const amounts = Array(count - 1).fill(perPerson);
    
    // Son kişi kalanı alır
    const remainder = total.minus(perPerson.times(count - 1));
    amounts.push(remainder);
    
    return amounts;
  }
}
```

**Zorunlu Kurallar:**
- TRY için her zaman 2 ondalık basamak
- ROUND_HALF_UP stratejisi kullan
- Bölünmüş ödemelerde yuvarlamayı belgele
- Eşit bölmede son kişi kalanı alır

#### Para Birimi Yönetimi

```typescript
// ✅ DOĞRU - Para birimi ile birlikte sakla
interface MonetaryAmount {
  amount: Decimal;
  currency: string;
}

const payment: MonetaryAmount = {
  amount: new Decimal('100.50'),
  currency: 'TRY'
};

// ❌ YANLIŞ - Para birimlerini karıştırma
const totalTRY = new Decimal('100.00');
const totalUSD = new Decimal('50.00');
const wrong = totalTRY.plus(totalUSD); // YANLIŞ!
```

**Zorunlu Kontroller:**
- Para birimi kodu tutarla birlikte saklanır
- Para birimleri asla karıştırılmaz
- İsteklerde para birimi doğrulanır
- Gerekirse çoklu para birimi desteği


### 3. Ödeme Durum Makinesi (Payment State Machine)

#### ✅ Geçerli Geçişler

```typescript
// qr-payment-backend/src/modules/payment/constants/payment-states.ts
export const VALID_STATE_TRANSITIONS = {
  CREATED: ['INITIATED'],
  INITIATED: ['PENDING', 'REQUIRES_ACTION', 'FAILED'],
  REQUIRES_ACTION: ['PENDING', 'FAILED'],
  PENDING: ['SUCCESS', 'FAILED'],
  SUCCESS: [], // Final state
  FAILED: [], // Final state
  CANCELED: [], // Final state (admin only)
  EXPIRED: [] // Final state (timeout)
};

export function isValidTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return VALID_STATE_TRANSITIONS[from]?.includes(to) ?? false;
}
```

**Durum Geçiş Akışı:**
```
CREATED → INITIATED → PENDING → SUCCESS
CREATED → INITIATED → FAILED
INITIATED → REQUIRES_ACTION → PENDING → SUCCESS
INITIATED → REQUIRES_ACTION → FAILED
PENDING → SUCCESS
PENDING → FAILED
* → CANCELED (sadece admin)
* → EXPIRED (timeout)
```

#### ❌ Geçersiz Geçişler

```typescript
// qr-payment-backend/src/modules/payment/services/payment-state.service.ts
@Injectable()
export class PaymentStateService {
  async transitionTo(paymentId: string, newStatus: PaymentStatus): Promise<void> {
    const payment = await this.paymentRepo.findById(paymentId);
    
    if (!isValidTransition(payment.status, newStatus)) {
      throw new InvalidStateTransitionException(
        payment.status,
        newStatus,
        `Cannot transition from ${payment.status} to ${newStatus}`
      );
    }
    
    await this.paymentRepo.updateStatus(paymentId, newStatus);
    await this.auditLog.log('payment.status.changed', {
      paymentId,
      from: payment.status,
      to: newStatus
    });
  }
}
```

**Yasaklanan Geçişler:**
- SUCCESS → FAILED (değiştirilemez)
- FAILED → SUCCESS (yeni ödeme oluştur)
- CANCELED → herhangi bir durum (final state)


### 4. Fazla Ödeme Önleme (Overpayment Prevention)

#### ✅ Ödeme Öncesi Doğrulama

```typescript
// qr-payment-backend/src/modules/payment/services/payment.service.ts
async initiatePayment(dto: InitiatePaymentDto): Promise<Payment> {
  // 1. Kalan bakiyeyi hesapla
  const remainingBalance = await this.calculateRemainingBalance(dto.billId);
  const requestedAmount = new Decimal(dto.amount);
  
  // 2. Fazla ödeme kontrolü
  if (requestedAmount.greaterThan(remainingBalance)) {
    throw new OverpaymentAttemptException(
      dto.billId,
      requestedAmount,
      remainingBalance
    );
  }
  
  // 3. Ödemeye devam et
  return this.processPayment(dto);
}
```

#### ✅ Ödeme Sırasında Kilitleme

```typescript
async processPayment(dto: InitiatePaymentDto): Promise<Payment> {
  // 1. Hesabı kilitle
  const lock = await this.redisService.acquireLock(
    `bill:${dto.billId}`,
    30000 // 30 saniye timeout
  );
  
  try {
    // 2. Kilit sonrası tekrar doğrula
    const currentBalance = await this.calculateRemainingBalance(dto.billId);
    const requestedAmount = new Decimal(dto.amount);
    
    if (requestedAmount.greaterThan(currentBalance)) {
      throw new OverpaymentAttemptException(
        dto.billId,
        requestedAmount,
        currentBalance
      );
    }
    
    // 3. Ödemeyi işle
    const payment = await this.createPayment(dto);
    
    return payment;
  } finally {
    // 4. Kilidi her durumda serbest bırak
    await lock.release();
  }
}
```

#### ✅ Ödeme Sonrası Doğrulama

```typescript
async createPayment(dto: InitiatePaymentDto): Promise<Payment> {
  return await this.prisma.$transaction(async (tx) => {
    // 1. Ödeme kaydı oluştur
    const payment = await tx.payment.create({
      data: {
        billId: dto.billId,
        amount: dto.amount,
        status: PaymentStatus.CREATED
      }
    });
    
    // 2. Allocation'ları oluştur
    await this.createAllocations(tx, payment, dto);
    
    // 3. Hesap durumunu güncelle
    const bill = await tx.bill.update({
      where: { id: dto.billId },
      data: { status: BillStatus.PARTIALLY_PAID }
    });
    
    // 4. Bütünlük kontrolü
    const totalPaid = await this.calculateTotalPaid(tx, dto.billId);
    if (totalPaid.greaterThan(bill.grandTotal)) {
      throw new Error('Fazla ödeme tespit edildi - rollback yapılıyor');
    }
    
    return payment;
  });
}
```

**Üç Katmanlı Koruma:**
1. ✅ Ödeme öncesi validasyon
2. ✅ Kilit sırasında re-validasyon
3. ✅ Transaction içinde final kontrol


### 5. Idempotency (Tekrar Edilebilirlik)

#### ✅ Anahtar Üretimi

```typescript
// qr-payment-backend/src/modules/payment/dto/initiate-payment.dto.ts
import { IsUUID } from 'class-validator';

export class InitiatePaymentDto {
  @IsUUID()
  idempotencyKey: string; // Client tarafından UUID v4 olarak gönderilir
  
  @IsUUID()
  billId: string;
  
  // ... diğer alanlar
}
```

**Kurallar:**
- Client UUID v4 sağlar
- Kapsam: müşteri session'ı başına
- TTL: 24 saat
- Veritabanında unique constraint

#### ✅ Implementasyon

```typescript
// qr-payment-backend/src/modules/payment/services/idempotency.service.ts
@Injectable()
export class IdempotencyService {
  async executeIdempotent<T>(
    key: string,
    sessionId: string,
    operation: () => Promise<T>
  ): Promise<T> {
    // 1. Mevcut kaydı kontrol et
    const existing = await this.findByKey(key, sessionId);
    if (existing) {
      this.logger.log('Idempotency key found, returning cached response', {
        key,
        sessionId
      });
      return existing.responsePayload as T;
    }
    
    // 2. Yeni işlemi çalıştır
    const result = await operation();
    
    // 3. Gelecek istekler için kaydet
    await this.prisma.idempotencyRecord.create({
      data: {
        key,
        sessionId,
        requestPayload: {},
        responsePayload: result,
        expiresAt: new Date(Date.now() + 86400000) // 24 saat
      }
    });
    
    return result;
  }
  
  private async findByKey(key: string, sessionId: string) {
    return this.prisma.idempotencyRecord.findUnique({
      where: {
        key_sessionId: { key, sessionId }
      }
    });
  }
}
```

#### ✅ Controller'da Kullanım

```typescript
@Post('initiate')
async initiatePayment(
  @Body() dto: InitiatePaymentDto,
  @Session() session: CustomerSession
) {
  return this.idempotencyService.executeIdempotent(
    dto.idempotencyKey,
    session.id,
    () => this.paymentService.initiatePayment(dto, session)
  );
}
```

**Faydaları:**
- ✅ Ağ hatalarında güvenli retry
- ✅ Çift ödeme önlenir
- ✅ Client-side güvenlik
- ✅ Audit trail


### 6. Denetim (Audit) Gereksinimleri

#### ✅ Her Finansal Olayı Logla

```typescript
// qr-payment-backend/src/modules/audit/services/audit.service.ts
@Injectable()
export class AuditService {
  async log(
    action: string,
    entityType: string,
    entityId: string,
    changes?: any,
    metadata?: any,
    actor: string = 'system'
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actor,
        action,
        entityType,
        entityId,
        changes,
        metadata,
        createdAt: new Date()
      }
    });
  }
}
```

**Loglanması Gereken Olaylar:**
- ✅ Ödeme oluşturuldu
- ✅ Ödeme başlatıldı
- ✅ Provider'a istek gönderildi
- ✅ Provider'dan yanıt alındı
- ✅ Ödeme durumu değişti
- ✅ Allocation oluşturuldu
- ✅ Hesap durumu değişti
- ✅ Webhook alındı
- ✅ Reconciliation çalıştırıldı

#### ✅ Audit Log Formatı

```typescript
interface AuditLogEntry {
  timestamp: string;      // ISO8601
  actor: string;          // userId veya 'system'
  action: string;         // 'payment.created'
  entityType: string;     // 'payment'
  entityId: string;       // paymentId
  changes?: {
    before: any;
    after: any;
  };
  metadata?: {
    billId?: string;
    amount?: string;
    currency?: string;
    [key: string]: any;
  };
}
```

#### ✅ Kullanım Örneği

```typescript
// Ödeme durumu değiştiğinde
await this.auditService.log(
  'payment.status.changed',
  'payment',
  payment.id,
  {
    before: { status: 'PENDING' },
    after: { status: 'SUCCESS' }
  },
  {
    billId: payment.billId,
    amount: payment.amount.toString(),
    currency: payment.currency,
    providerPaymentId: payment.providerPaymentId
  },
  'system'
);
```


---

## 📝 Kodlama Standartları

### 1. TypeScript Kuralları

#### ✅ Strict Mode - Her Zaman Aktif

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true
  }
}
```

#### ✅ Any Kullanma - Unknown veya Proper Types Kullan

```typescript
// ❌ YANLIŞ
function processData(data: any) {
  return data.value;
}

// ✅ DOĞRU - Unknown kullan
function processData(data: unknown) {
  if (typeof data === 'object' && data !== null && 'value' in data) {
    return (data as { value: string }).value;
  }
  throw new Error('Invalid data');
}

// ✅ DOĞRU - Proper type kullan
interface DataType {
  value: string;
}

function processData(data: DataType) {
  return data.value;
}
```

#### ✅ Magic Number Kullanma - Constant veya Enum Kullan

```typescript
// ❌ YANLIŞ
if (payment.amount > 100000) {
  throw new Error('Amount too high');
}

// ✅ DOĞRU - Constant kullan
const MAX_PAYMENT_AMOUNT = new Decimal('100000.00');

if (payment.amount.greaterThan(MAX_PAYMENT_AMOUNT)) {
  throw new MaxPaymentAmountExceededException(payment.amount);
}
```

#### ✅ Explicit Return Types - Tüm Fonksiyonlar

```typescript
// ❌ YANLIŞ
async function calculateTotal(billId: string) {
  const bill = await this.billRepo.findById(billId);
  return bill.grandTotal;
}

// ✅ DOĞRU
async function calculateTotal(billId: string): Promise<Decimal> {
  const bill = await this.billRepo.findById(billId);
  return bill.grandTotal;
}
```

### 2. İsimlendirme Kuralları

```typescript
// ✅ Dosyalar: kebab-case
// payment-service.ts
// bill-repository.ts
// decimal-helper.ts

// ✅ Sınıflar: PascalCase
class PaymentService {}
class BillRepository {}
class DecimalHelper {}

// ✅ Interface'ler: PascalCase with I prefix
interface IPaymentProvider {}
interface ILockService {}

// ✅ Fonksiyonlar: camelCase
function calculateTotal() {}
function processPayment() {}

// ✅ Sabitler: UPPER_SNAKE_CASE
const MAX_PAYMENT_AMOUNT = new Decimal('100000.00');
const MIN_PAYMENT_AMOUNT = new Decimal('1.00');
const LOCK_TIMEOUT = 30000;

// ✅ Enum'lar: PascalCase
enum PaymentStatus {
  CREATED = 'CREATED',
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS'
}
```


### 3. Hata Yönetimi (Error Handling)

#### ✅ Domain-Specific Exception'lar Kullan

```typescript
// qr-payment-backend/src/common/exceptions/payment-exceptions.ts
import { HttpException, HttpStatus } from '@nestjs/common';
import { Decimal } from 'decimal.js';

export class InsufficientBalanceException extends HttpException {
  constructor(
    billId: string,
    requestedAmount: Decimal,
    availableAmount: Decimal
  ) {
    super(
      {
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'InsufficientBalance',
        message: 'Requested amount exceeds available balance',
        details: {
          billId,
          requestedAmount: requestedAmount.toString(),
          availableAmount: availableAmount.toString()
        }
      },
      HttpStatus.BAD_REQUEST
    );
  }
}

export class OverpaymentAttemptException extends HttpException {
  constructor(
    billId: string,
    requestedAmount: Decimal,
    remainingBalance: Decimal
  ) {
    super(
      {
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'OverpaymentAttempt',
        message: 'Cannot pay more than remaining balance',
        details: {
          billId,
          requestedAmount: requestedAmount.toString(),
          remainingBalance: remainingBalance.toString()
        }
      },
      HttpStatus.BAD_REQUEST
    );
  }
}

export class InvalidStateTransitionException extends HttpException {
  constructor(from: string, to: string, reason: string) {
    super(
      {
        statusCode: HttpStatus.CONFLICT,
        error: 'InvalidStateTransition',
        message: reason,
        details: { from, to }
      },
      HttpStatus.CONFLICT
    );
  }
}
```

#### ✅ Global Exception Filter

```typescript
// qr-payment-backend/src/common/filters/http-exception.filter.ts
import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';
import { Response } from 'express';
import { LoggerService } from '../../logger/logger.service';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: LoggerService) {}

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // Production'da stack trace gösterme
    const errorResponse = {
      ...(typeof exceptionResponse === 'object' ? exceptionResponse : { message: exceptionResponse }),
      timestamp: new Date().toISOString()
    };

    // Hataları logla (hassas veri maskelenerek)
    this.logger.error('HTTP Exception', exception.stack, {
      status,
      response: errorResponse
    });

    response.status(status).json(errorResponse);
  }
}
```


### 4. Kod Organizasyonu

#### ✅ Repository Pattern

```typescript
// qr-payment-backend/src/modules/payment/repositories/payment.repository.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { Payment, PaymentStatus } from '@prisma/client';

@Injectable()
export class PaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Payment | null> {
    return this.prisma.payment.findUnique({
      where: { id },
      include: {
        bill: true,
        allocations: {
          include: {
            billItem: true
          }
        }
      }
    });
  }

  async findByBillId(billId: string): Promise<Payment[]> {
    return this.prisma.payment.findMany({
      where: { billId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async create(data: any): Promise<Payment> {
    return this.prisma.payment.create({ data });
  }

  async updateStatus(id: string, status: PaymentStatus): Promise<Payment> {
    return this.prisma.payment.update({
      where: { id },
      data: { status, updatedAt: new Date() }
    });
  }
}
```

#### ✅ Service Layer - Business Logic

```typescript
// qr-payment-backend/src/modules/payment/services/payment.service.ts
import { Injectable } from '@nestjs/common';
import { PaymentRepository } from '../repositories/payment.repository';
import { BillRepository } from '../../bill/repositories/bill.repository';
import { RedisService } from '../../../redis/redis.service';
import { Decimal } from 'decimal.js';

@Injectable()
export class PaymentService {
  constructor(
    private readonly paymentRepo: PaymentRepository,
    private readonly billRepo: BillRepository,
    private readonly redisService: RedisService,
    private readonly logger: LoggerService
  ) {}

  async initiatePayment(dto: InitiatePaymentDto): Promise<Payment> {
    // Business logic burada
    const lock = await this.redisService.acquireLock(`bill:${dto.billId}`, 30000);
    
    try {
      // 1. Validasyon
      await this.validatePaymentRequest(dto);
      
      // 2. Ödeme oluştur
      const payment = await this.createPayment(dto);
      
      // 3. Provider'a gönder
      await this.sendToProvider(payment);
      
      return payment;
    } finally {
      await lock.release();
    }
  }

  private async validatePaymentRequest(dto: InitiatePaymentDto): Promise<void> {
    const bill = await this.billRepo.findById(dto.billId);
    
    if (!bill) {
      throw new BillNotFoundException(dto.billId);
    }
    
    const remainingBalance = await this.calculateRemainingBalance(dto.billId);
    const requestedAmount = new Decimal(dto.amount);
    
    if (requestedAmount.greaterThan(remainingBalance)) {
      throw new OverpaymentAttemptException(dto.billId, requestedAmount, remainingBalance);
    }
  }
}
```

#### ✅ SOLID Prensipleri

**Single Responsibility Principle:**
```typescript
// ✅ Her sınıf tek bir sorumluluğa sahip
class PaymentService {} // Ödeme business logic
class PaymentRepository {} // Veri erişimi
class PaymentValidator {} // Validasyon
class PaymentStateService {} // Durum yönetimi
```

**Dependency Injection:**
```typescript
// ✅ Constructor injection kullan
@Injectable()
export class PaymentService {
  constructor(
    private readonly paymentRepo: PaymentRepository,
    private readonly billRepo: BillRepository,
    private readonly logger: LoggerService
  ) {}
}
```


### 5. Test Gereksinimleri

#### ✅ Unit Test Örneği

```typescript
// qr-payment-backend/src/modules/payment/services/payment.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { PaymentService } from './payment.service';
import { PaymentRepository } from '../repositories/payment.repository';
import { Decimal } from 'decimal.js';

describe('PaymentService', () => {
  let service: PaymentService;
  let paymentRepo: jest.Mocked<PaymentRepository>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: PaymentRepository,
          useValue: {
            findById: jest.fn(),
            create: jest.fn(),
            updateStatus: jest.fn()
          }
        }
      ]
    }).compile();

    service = module.get<PaymentService>(PaymentService);
    paymentRepo = module.get(PaymentRepository);
  });

  describe('calculateRemainingBalance', () => {
    it('should calculate correct remaining balance', async () => {
      const billId = 'bill-123';
      const grandTotal = new Decimal('100.00');
      const totalPaid = new Decimal('30.00');

      jest.spyOn(service as any, 'getBillTotal').mockResolvedValue(grandTotal);
      jest.spyOn(service as any, 'getTotalPaid').mockResolvedValue(totalPaid);

      const result = await service.calculateRemainingBalance(billId);

      expect(result.toString()).toBe('70.00');
    });

    it('should return zero when bill is fully paid', async () => {
      const billId = 'bill-123';
      const grandTotal = new Decimal('100.00');
      const totalPaid = new Decimal('100.00');

      jest.spyOn(service as any, 'getBillTotal').mockResolvedValue(grandTotal);
      jest.spyOn(service as any, 'getTotalPaid').mockResolvedValue(totalPaid);

      const result = await service.calculateRemainingBalance(billId);

      expect(result.toString()).toBe('0.00');
    });
  });

  describe('initiatePayment', () => {
    it('should throw OverpaymentAttemptException when amount exceeds balance', async () => {
      const dto = {
        billId: 'bill-123',
        amount: '150.00',
        type: PaymentType.FULL
      };

      jest.spyOn(service, 'calculateRemainingBalance')
        .mockResolvedValue(new Decimal('100.00'));

      await expect(service.initiatePayment(dto))
        .rejects
        .toThrow(OverpaymentAttemptException);
    });
  });
});
```

#### ✅ Integration Test Örneği

```typescript
// qr-payment-backend/test/payment.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('Payment (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = app.get<PrismaService>(PrismaService);
    await app.init();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  describe('POST /api/v1/payments/initiate', () => {
    it('should initiate payment successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/initiate')
        .set('X-Session-Token', 'valid-session-token')
        .send({
          billId: 'bill-123',
          type: 'FULL',
          amount: '100.00',
          idempotencyKey: 'unique-key-123'
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe('CREATED');
      expect(response.body.amount).toBe('100.00');
    });

    it('should return 400 when amount exceeds balance', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/initiate')
        .set('X-Session-Token', 'valid-session-token')
        .send({
          billId: 'bill-123',
          type: 'FULL',
          amount: '999999.00',
          idempotencyKey: 'unique-key-456'
        })
        .expect(400);
    });
  });
});
```

**Test Gereksinimleri:**
- ✅ Unit test coverage: > 80%
- ✅ Kritik akışlar için integration testler
- ✅ Ödeme senaryoları için E2E testler
- ✅ External bağımlılıkları mock'la
- ✅ Edge case'leri ve hataları test et


### 6. Dokümantasyon Standartları

#### ✅ JSDoc ile API Dokümantasyonu

```typescript
/**
 * Ödeme işlemini başlatır ve provider'a gönderir
 * 
 * @param dto - Ödeme başlatma bilgileri
 * @param session - Müşteri session bilgisi
 * @returns Oluşturulan ödeme kaydı
 * @throws {BillNotFoundException} Hesap bulunamadığında
 * @throws {OverpaymentAttemptException} Tutar kalan bakiyeyi aştığında
 * @throws {InvalidPaymentTypeException} Geçersiz ödeme tipi
 * 
 * @example
 * ```typescript
 * const payment = await paymentService.initiatePayment({
 *   billId: 'bill-123',
 *   type: PaymentType.FULL,
 *   amount: '100.00',
 *   idempotencyKey: 'unique-key'
 * }, session);
 * ```
 */
async initiatePayment(
  dto: InitiatePaymentDto,
  session: CustomerSession
): Promise<Payment> {
  // Implementation
}
```

#### ✅ Swagger/OpenAPI Dokümantasyonu

```typescript
// qr-payment-backend/src/modules/payment/controllers/payment.controller.ts
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Payments')
@Controller('payments')
export class PaymentController {
  
  @Post('initiate')
  @ApiBearerAuth('session-token')
  @ApiOperation({ 
    summary: 'Ödeme başlat',
    description: 'Yeni bir ödeme işlemi başlatır ve ödeme sağlayıcısına gönderir'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Ödeme başarıyla başlatıldı',
    type: PaymentResponseDto
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Geçersiz istek veya fazla ödeme girişimi'
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Geçersiz veya süresi dolmuş session'
  })
  async initiatePayment(
    @Body() dto: InitiatePaymentDto,
    @Session() session: CustomerSession
  ): Promise<PaymentResponseDto> {
    return this.paymentService.initiatePayment(dto, session);
  }
}
```

#### ✅ README Yapısı

Her modül için README.md:
```markdown
# Payment Module

## Genel Bakış
Ödeme işlemlerini yöneten modül.

## Sorumluluklar
- Ödeme başlatma
- Ödeme durumu takibi
- Provider entegrasyonu
- Idempotency yönetimi

## Kullanım

### Ödeme Başlatma
\`\`\`typescript
const payment = await paymentService.initiatePayment(dto, session);
\`\`\`

## API Endpoints
- POST /api/v1/payments/initiate
- GET /api/v1/payments/:id
- GET /api/v1/payments/bill/:billId

## Bağımlılıklar
- BillModule
- SessionModule
- RedisModule
- ProviderModule

## Test
\`\`\`bash
npm test -- payment
\`\`\`
```


### 7. Git Commit Mesajları

#### ✅ Format: `type(scope): message`

**Commit Tipleri:**
- `feat`: Yeni özellik
- `fix`: Bug düzeltme
- `refactor`: Kod yeniden yapılandırma
- `test`: Test ekleme
- `docs`: Dokümantasyon
- `chore`: Bakım işleri
- `perf`: Performans iyileştirme
- `style`: Kod formatı (işlevselliği etkilemeyen)

**Örnekler:**
```bash
# ✅ İyi commit mesajları
feat(payment): add split equally payment type
fix(payment): prevent overpayment in concurrent requests
refactor(bill): extract allocation logic to separate service
test(payment): add unit tests for idempotency
docs(api): update swagger documentation for payment endpoints
chore(deps): upgrade prisma to 5.8.1

# ❌ Kötü commit mesajları
update code
fix bug
changes
wip
```

**Detaylı Commit Örneği:**
```bash
feat(payment): implement idempotency for payment initiation

- Add IdempotencyService with 24h TTL
- Store request/response in idempotency_records table
- Return cached response for duplicate requests
- Add unique constraint on (key, sessionId)

Closes #123
```

### 8. Code Review Checklist

#### ✅ Her PR İçin Kontrol Edilmesi Gerekenler

**Kod Kalitesi:**
- [ ] Hardcoded değer yok
- [ ] Magic number yok (constant kullanılmış)
- [ ] TypeScript strict mode uyumlu
- [ ] Kullanılmayan import/değişken yok
- [ ] Proper return type'lar var

**Güvenlik:**
- [ ] Input validasyonu yapılmış
- [ ] Hassas veri loglanmamış
- [ ] SQL injection koruması var (Prisma kullanılmış)
- [ ] Rate limiting uygulanmış
- [ ] Authentication/authorization kontrolleri var

**Finansal Güvenlik:**
- [ ] Decimal kullanılmış (float yok)
- [ ] Transaction boundary'leri doğru
- [ ] Concurrency control var (locking)
- [ ] Overpayment kontrolü yapılmış
- [ ] Audit log eklendi

**Test:**
- [ ] Unit testler yazılmış
- [ ] Test coverage > 80%
- [ ] Edge case'ler test edilmiş
- [ ] Integration testler var (kritik akışlar için)

**Dokümantasyon:**
- [ ] JSDoc eklenmiş
- [ ] README güncellenmiş
- [ ] Swagger dokümantasyonu var
- [ ] Karmaşık logic için inline comment var

**Performans:**
- [ ] N+1 query problemi yok
- [ ] Gereksiz DB sorgusu yok
- [ ] Index'ler uygun
- [ ] Cache kullanımı değerlendirilmiş


---

## 🏗️ Mimari ve Tasarım

### 1. Katmanlı Mimari

```
┌─────────────────────────────────────────┐
│         Controller Layer                │
│  (HTTP, Validation, Auth Guards)        │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│         Service Layer                   │
│  (Business Logic, Orchestration)        │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│       Repository Layer                  │
│  (Data Access, Prisma Queries)          │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│         Database Layer                  │
│  (MySQL, Redis)                         │
└─────────────────────────────────────────┘
```

### 2. Modül Yapısı

```
src/modules/payment/
├── controllers/
│   └── payment.controller.ts          # HTTP endpoints
├── services/
│   ├── payment.service.ts             # Ana business logic
│   ├── payment-state.service.ts       # Durum yönetimi
│   ├── idempotency.service.ts         # Idempotency
│   └── allocation.service.ts          # Allocation logic
├── repositories/
│   └── payment.repository.ts          # Veri erişimi
├── dto/
│   ├── initiate-payment.dto.ts        # Request DTO
│   └── payment-response.dto.ts        # Response DTO
├── entities/
│   └── payment.entity.ts              # Domain entity
├── guards/
│   └── session.guard.ts               # Session doğrulama
├── exceptions/
│   └── payment-exceptions.ts          # Custom exceptions
├── constants/
│   └── payment-constants.ts           # Sabitler
└── payment.module.ts                  # Module definition
```

### 3. Dependency Injection Pattern

```typescript
// payment.module.ts
@Module({
  imports: [
    DatabaseModule,
    RedisModule,
    BillModule,
    SessionModule,
    ProviderModule
  ],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    PaymentRepository,
    PaymentStateService,
    IdempotencyService,
    AllocationService,
    {
      provide: 'IPaymentProvider',
      useClass: MockPaymentProvider // veya RealPaymentProvider
    }
  ],
  exports: [PaymentService]
})
export class PaymentModule {}
```

### 4. Interface-Based Design

```typescript
// qr-payment-backend/src/modules/provider/interfaces/payment-provider.interface.ts
export interface IPaymentProvider {
  /**
   * Ödeme işlemini başlatır
   */
  initiatePayment(request: PaymentRequest): Promise<PaymentResponse>;
  
  /**
   * Ödeme durumunu sorgular
   */
  queryPaymentStatus(providerPaymentId: string): Promise<PaymentStatusResponse>;
  
  /**
   * Ödemeyi iptal eder
   */
  cancelPayment(providerPaymentId: string): Promise<void>;
}

// Mock implementasyon
@Injectable()
export class MockPaymentProvider implements IPaymentProvider {
  async initiatePayment(request: PaymentRequest): Promise<PaymentResponse> {
    // Mock implementation
  }
}

// Gerçek implementasyon
@Injectable()
export class StripePaymentProvider implements IPaymentProvider {
  async initiatePayment(request: PaymentRequest): Promise<PaymentResponse> {
    // Stripe API call
  }
}
```


### 5. Domain-Driven Design (DDD)

#### ✅ Aggregate Root - Bill

```typescript
// qr-payment-backend/src/modules/bill/entities/bill.entity.ts
import { Decimal } from 'decimal.js';

export class Bill {
  private _id: string;
  private _items: BillItem[];
  private _status: BillStatus;
  private _grandTotal: Decimal;
  private _version: number;

  constructor(data: any) {
    this._id = data.id;
    this._items = data.items.map(item => new BillItem(item));
    this._status = data.status;
    this._grandTotal = new Decimal(data.grandTotal);
    this._version = data.version;
  }

  // Business logic methods
  canAcceptPayment(amount: Decimal): boolean {
    const remaining = this.calculateRemainingBalance();
    return amount.lessThanOrEqualTo(remaining) && amount.greaterThan(0);
  }

  calculateRemainingBalance(): Decimal {
    const totalPaid = this._items.reduce(
      (sum, item) => sum.plus(item.getPaidAmount()),
      new Decimal(0)
    );
    return this._grandTotal.minus(totalPaid);
  }

  markAsPartiallyPaid(): void {
    if (this._status === BillStatus.PAID) {
      throw new Error('Cannot modify paid bill');
    }
    this._status = BillStatus.PARTIALLY_PAID;
  }

  markAsPaid(): void {
    const remaining = this.calculateRemainingBalance();
    if (!remaining.equals(0)) {
      throw new Error('Bill still has remaining balance');
    }
    this._status = BillStatus.PAID;
  }

  // Getters
  get id(): string { return this._id; }
  get status(): BillStatus { return this._status; }
  get grandTotal(): Decimal { return this._grandTotal; }
  get items(): BillItem[] { return [...this._items]; }
}
```

#### ✅ Value Object - Money

```typescript
// qr-payment-backend/src/common/value-objects/money.ts
import { Decimal } from 'decimal.js';

export class Money {
  private readonly _amount: Decimal;
  private readonly _currency: string;

  constructor(amount: string | Decimal, currency: string = 'TRY') {
    this._amount = new Decimal(amount);
    this._currency = currency;
    
    if (this._amount.isNegative()) {
      throw new Error('Money amount cannot be negative');
    }
  }

  add(other: Money): Money {
    this.ensureSameCurrency(other);
    return new Money(this._amount.plus(other._amount), this._currency);
  }

  subtract(other: Money): Money {
    this.ensureSameCurrency(other);
    const result = this._amount.minus(other._amount);
    if (result.isNegative()) {
      throw new Error('Result cannot be negative');
    }
    return new Money(result, this._currency);
  }

  multiply(multiplier: number | Decimal): Money {
    return new Money(this._amount.times(multiplier), this._currency);
  }

  isGreaterThan(other: Money): boolean {
    this.ensureSameCurrency(other);
    return this._amount.greaterThan(other._amount);
  }

  equals(other: Money): boolean {
    return this._currency === other._currency && 
           this._amount.equals(other._amount);
  }

  private ensureSameCurrency(other: Money): void {
    if (this._currency !== other._currency) {
      throw new Error(`Cannot operate on different currencies: ${this._currency} vs ${other._currency}`);
    }
  }

  toString(): string {
    return `${this._amount.toFixed(2)} ${this._currency}`;
  }

  get amount(): Decimal { return this._amount; }
  get currency(): string { return this._currency; }
}
```


---

## 🚀 Deployment ve Operasyon

### 1. Environment Yapılandırması

#### ✅ Development (.env.development)

```bash
NODE_ENV=development
PORT=3000
API_PREFIX=api/v1

# Database
DATABASE_URL=mysql://root:password@localhost:3306/qr_payment_dev

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Security (Development keys - CHANGE IN PRODUCTION!)
JWT_SECRET=dev-jwt-secret-change-in-production
QR_TOKEN_SECRET=dev-qr-secret-change-in-production
SESSION_SECRET=dev-session-secret-change-in-production

# Payment Provider
PAYMENT_PROVIDER=mock

# Logging
LOG_LEVEL=debug
LOG_FORMAT=json
```

#### ✅ Production (.env.production)

```bash
NODE_ENV=production
PORT=3000
API_PREFIX=api/v1

# Database (Use connection pooling)
DATABASE_URL=mysql://user:password@prod-db.example.com:3306/qr_payment
DATABASE_POOL_MIN=5
DATABASE_POOL_MAX=20

# Redis (Use password and TLS)
REDIS_HOST=prod-redis.example.com
REDIS_PORT=6380
REDIS_PASSWORD=${REDIS_PASSWORD_FROM_SECRETS_MANAGER}
REDIS_TLS=true

# Security (Load from AWS Secrets Manager or similar)
JWT_SECRET=${JWT_SECRET_FROM_SECRETS_MANAGER}
QR_TOKEN_SECRET=${QR_TOKEN_SECRET_FROM_SECRETS_MANAGER}
SESSION_SECRET=${SESSION_SECRET_FROM_SECRETS_MANAGER}

# Payment Provider
PAYMENT_PROVIDER=stripe
PAYMENT_PROVIDER_API_KEY=${STRIPE_API_KEY}
PAYMENT_PROVIDER_SECRET_KEY=${STRIPE_SECRET_KEY}
PAYMENT_PROVIDER_WEBHOOK_SECRET=${STRIPE_WEBHOOK_SECRET}

# Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Monitoring
ENABLE_METRICS=true
SENTRY_DSN=${SENTRY_DSN}
```

### 2. Docker Deployment

#### ✅ Production Dockerfile

```dockerfile
# qr-payment-backend/docker/Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci --only=production && \
    npm cache clean --force

# Copy source
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build application
RUN npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Copy from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package*.json ./

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

USER nestjs

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD node -e "require('http').get('http://localhost:3000/api/v1/health/live', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

CMD ["node", "dist/main"]
```

#### ✅ Docker Compose (Production)

```yaml
# docker/docker-compose.yml
version: '3.8'

services:
  app:
    build:
      context: ..
      dockerfile: docker/Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_HOST=redis
      - REDIS_PORT=6379
    depends_on:
      - db
      - redis
    restart: unless-stopped
    networks:
      - qr-payment-network

  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      MYSQL_DATABASE: qr_payment
      MYSQL_USER: ${DB_USER}
      MYSQL_PASSWORD: ${DB_PASSWORD}
    volumes:
      - mysql-data:/var/lib/mysql
    restart: unless-stopped
    networks:
      - qr-payment-network

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis-data:/data
    restart: unless-stopped
    networks:
      - qr-payment-network

volumes:
  mysql-data:
  redis-data:

networks:
  qr-payment-network:
    driver: bridge
```


### 3. CI/CD Pipeline

#### ✅ GitHub Actions Örneği

```yaml
# .github/workflows/ci-cd.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      mysql:
        image: mysql:8.0
        env:
          MYSQL_ROOT_PASSWORD: test
          MYSQL_DATABASE: qr_payment_test
        ports:
          - 3306:3306
        options: >-
          --health-cmd="mysqladmin ping"
          --health-interval=10s
          --health-timeout=5s
          --health-retries=3
      
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Generate Prisma Client
        run: npx prisma generate
      
      - name: Run migrations
        run: npx prisma migrate deploy
        env:
          DATABASE_URL: mysql://root:test@localhost:3306/qr_payment_test
      
      - name: Run linter
        run: npm run lint
      
      - name: Run tests
        run: npm run test:cov
        env:
          DATABASE_URL: mysql://root:test@localhost:3306/qr_payment_test
          REDIS_HOST: localhost
          REDIS_PORT: 6379
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info

  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2
      
      - name: Login to Docker Hub
        uses: docker/login-action@v2
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}
      
      - name: Build and push
        uses: docker/build-push-action@v4
        with:
          context: .
          file: ./docker/Dockerfile
          push: true
          tags: |
            myorg/qr-payment-backend:latest
            myorg/qr-payment-backend:${{ github.sha }}
          cache-from: type=registry,ref=myorg/qr-payment-backend:buildcache
          cache-to: type=registry,ref=myorg/qr-payment-backend:buildcache,mode=max

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - name: Deploy to production
        run: |
          # AWS ECS, Kubernetes, veya diğer deployment
          echo "Deploying to production..."
```

### 4. Monitoring ve Alerting

#### ✅ Health Check Endpoints

```typescript
// qr-payment-backend/src/health/health.controller.ts
import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';
import { RedisHealthIndicator } from './redis-health.indicator';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private prisma: PrismaHealthIndicator,
    private redis: RedisHealthIndicator
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.prisma.pingCheck('database'),
      () => this.redis.isHealthy('redis'),
      () => this.checkMemory(),
    ]);
  }

  @Get('live')
  @HealthCheck()
  liveness() {
    // Kubernetes liveness probe
    return { status: 'ok' };
  }

  @Get('ready')
  @HealthCheck()
  readiness() {
    // Kubernetes readiness probe
    return this.health.check([
      () => this.prisma.pingCheck('database'),
      () => this.redis.isHealthy('redis'),
    ]);
  }

  private async checkMemory() {
    const used = process.memoryUsage();
    const heapUsedMB = Math.round(used.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(used.heapTotal / 1024 / 1024);
    
    return {
      memory: {
        status: heapUsedMB < 500 ? 'up' : 'down',
        heapUsed: `${heapUsedMB}MB`,
        heapTotal: `${heapTotalMB}MB`
      }
    };
  }
}
```


#### ✅ Prometheus Metrics

```typescript
// qr-payment-backend/src/metrics/metrics.service.ts
import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Registry } from 'prom-client';

@Injectable()
export class MetricsService {
  private readonly registry: Registry;
  
  // Counters
  private readonly paymentInitiatedCounter: Counter;
  private readonly paymentSuccessCounter: Counter;
  private readonly paymentFailedCounter: Counter;
  
  // Histograms
  private readonly paymentDurationHistogram: Histogram;
  private readonly dbQueryDurationHistogram: Histogram;

  constructor() {
    this.registry = new Registry();
    
    // Payment counters
    this.paymentInitiatedCounter = new Counter({
      name: 'payment_initiated_total',
      help: 'Total number of payment initiations',
      labelNames: ['type', 'currency'],
      registers: [this.registry]
    });
    
    this.paymentSuccessCounter = new Counter({
      name: 'payment_success_total',
      help: 'Total number of successful payments',
      labelNames: ['type', 'currency'],
      registers: [this.registry]
    });
    
    this.paymentFailedCounter = new Counter({
      name: 'payment_failed_total',
      help: 'Total number of failed payments',
      labelNames: ['type', 'reason'],
      registers: [this.registry]
    });
    
    // Duration histograms
    this.paymentDurationHistogram = new Histogram({
      name: 'payment_duration_seconds',
      help: 'Payment processing duration',
      labelNames: ['type'],
      buckets: [0.1, 0.5, 1, 2, 5, 10],
      registers: [this.registry]
    });
  }

  recordPaymentInitiated(type: string, currency: string): void {
    this.paymentInitiatedCounter.inc({ type, currency });
  }

  recordPaymentSuccess(type: string, currency: string): void {
    this.paymentSuccessCounter.inc({ type, currency });
  }

  recordPaymentFailed(type: string, reason: string): void {
    this.paymentFailedCounter.inc({ type, reason });
  }

  recordPaymentDuration(type: string, durationSeconds: number): void {
    this.paymentDurationHistogram.observe({ type }, durationSeconds);
  }

  getMetrics(): Promise<string> {
    return this.registry.metrics();
  }
}
```

### 5. Logging ve Error Tracking

#### ✅ Structured Logging

```typescript
// qr-payment-backend/src/logger/logger.service.ts
import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';
import { maskSensitiveData } from '../common/utils/mask-sensitive-data';

@Injectable()
export class LoggerService implements NestLoggerService {
  private logger: winston.Logger;

  constructor() {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: {
        service: 'qr-payment-backend',
        environment: process.env.NODE_ENV
      },
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        }),
        new winston.transports.File({ 
          filename: 'logs/error.log', 
          level: 'error',
          maxsize: 5242880, // 5MB
          maxFiles: 5
        }),
        new winston.transports.File({ 
          filename: 'logs/combined.log',
          maxsize: 5242880,
          maxFiles: 5
        })
      ]
    });
  }

  log(message: string, context?: any) {
    this.logger.info(message, maskSensitiveData(context));
  }

  error(message: string, trace?: string, context?: any) {
    this.logger.error(message, {
      trace,
      ...maskSensitiveData(context)
    });
  }

  warn(message: string, context?: any) {
    this.logger.warn(message, maskSensitiveData(context));
  }

  debug(message: string, context?: any) {
    this.logger.debug(message, maskSensitiveData(context));
  }
}
```


### 6. Backup ve Recovery

#### ✅ Database Backup Stratejisi

```bash
#!/bin/bash
# scripts/backup-database.sh

# Değişkenler
BACKUP_DIR="/backups/mysql"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="qr_payment"
RETENTION_DAYS=30

# Backup oluştur
mysqldump \
  --host=${DB_HOST} \
  --user=${DB_USER} \
  --password=${DB_PASSWORD} \
  --single-transaction \
  --routines \
  --triggers \
  --events \
  ${DB_NAME} | gzip > ${BACKUP_DIR}/${DB_NAME}_${DATE}.sql.gz

# Eski backup'ları temizle
find ${BACKUP_DIR} -name "${DB_NAME}_*.sql.gz" -mtime +${RETENTION_DAYS} -delete

# S3'e yükle (opsiyonel)
aws s3 cp ${BACKUP_DIR}/${DB_NAME}_${DATE}.sql.gz \
  s3://my-backups/mysql/${DB_NAME}_${DATE}.sql.gz

echo "Backup completed: ${DB_NAME}_${DATE}.sql.gz"
```

#### ✅ Recovery Prosedürü

```bash
#!/bin/bash
# scripts/restore-database.sh

BACKUP_FILE=$1

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: ./restore-database.sh <backup-file>"
  exit 1
fi

# Backup'ı indir (S3'ten)
aws s3 cp s3://my-backups/mysql/${BACKUP_FILE} /tmp/${BACKUP_FILE}

# Restore et
gunzip < /tmp/${BACKUP_FILE} | mysql \
  --host=${DB_HOST} \
  --user=${DB_USER} \
  --password=${DB_PASSWORD} \
  ${DB_NAME}

echo "Database restored from ${BACKUP_FILE}"
```

### 7. Güvenlik Hardening

#### ✅ Production Güvenlik Checklist

**Network Security:**
- [ ] HTTPS zorunlu (TLS 1.2+)
- [ ] Firewall kuralları yapılandırılmış
- [ ] VPC/Private subnet kullanımı
- [ ] Security group'lar minimum privilege
- [ ] DDoS koruması aktif

**Application Security:**
- [ ] Helmet middleware aktif
- [ ] CORS doğru yapılandırılmış
- [ ] Rate limiting aktif
- [ ] Input validation her katmanda
- [ ] SQL injection koruması (Prisma)
- [ ] XSS koruması
- [ ] CSRF koruması

**Authentication & Authorization:**
- [ ] JWT secret güçlü ve güvenli
- [ ] Session timeout yapılandırılmış
- [ ] Token rotation implementasyonu
- [ ] Role-based access control
- [ ] Admin endpoint'leri korunmuş

**Data Security:**
- [ ] Hassas veriler şifreli
- [ ] Database encryption at rest
- [ ] Backup'lar şifreli
- [ ] Secrets manager kullanımı
- [ ] PCI DSS compliance

**Monitoring & Alerting:**
- [ ] Failed login attempts monitored
- [ ] Unusual payment patterns detected
- [ ] High error rate alerts
- [ ] Security event logging
- [ ] Intrusion detection system


---

## 📊 Performans Optimizasyonu

### 1. Database Optimizasyonu

#### ✅ Index Stratejisi

```prisma
// prisma/schema.prisma

model Payment {
  id                String        @id @default(uuid())
  billId            String
  sessionId         String
  status            PaymentStatus
  providerPaymentId String?       @unique
  createdAt         DateTime      @default(now())
  
  // Performans için index'ler
  @@index([billId, status])           // Bill'e göre ödeme sorgulama
  @@index([sessionId])                // Session'a göre ödeme sorgulama
  @@index([status, createdAt])        // Durum ve tarih bazlı sorgular
  @@index([providerPaymentId])        // Provider ID ile hızlı arama
  @@map("payments")
}

model Bill {
  id        String     @id @default(uuid())
  tableId   String
  status    BillStatus
  createdAt DateTime   @default(now())
  
  @@index([tableId, status])          // Masa ve durum bazlı sorgular
  @@index([status, createdAt])        // Durum ve tarih bazlı raporlar
  @@map("bills")
}
```

#### ✅ Query Optimizasyonu

```typescript
// ❌ YANLIŞ - N+1 Query Problem
async getBillsWithPayments(): Promise<Bill[]> {
  const bills = await this.prisma.bill.findMany();
  
  for (const bill of bills) {
    bill.payments = await this.prisma.payment.findMany({
      where: { billId: bill.id }
    });
  }
  
  return bills;
}

// ✅ DOĞRU - Include ile tek sorguda
async getBillsWithPayments(): Promise<Bill[]> {
  return this.prisma.bill.findMany({
    include: {
      payments: true,
      items: true
    }
  });
}

// ✅ DOĞRU - Select ile sadece gerekli alanlar
async getBillSummaries(): Promise<BillSummary[]> {
  return this.prisma.bill.findMany({
    select: {
      id: true,
      status: true,
      grandTotal: true,
      createdAt: true
    }
  });
}
```

### 2. Caching Stratejisi

#### ✅ Redis Cache Kullanımı

```typescript
// qr-payment-backend/src/modules/bill/services/bill-cache.service.ts
import { Injectable } from '@nestjs/common';
import { RedisService } from '../../../redis/redis.service';
import { Bill } from '@prisma/client';

@Injectable()
export class BillCacheService {
  private readonly CACHE_TTL = 300; // 5 dakika
  private readonly CACHE_PREFIX = 'bill:';

  constructor(private readonly redis: RedisService) {}

  async getBill(billId: string): Promise<Bill | null> {
    const cached = await this.redis.get(`${this.CACHE_PREFIX}${billId}`);
    
    if (cached) {
      return JSON.parse(cached);
    }
    
    return null;
  }

  async setBill(bill: Bill): Promise<void> {
    await this.redis.setex(
      `${this.CACHE_PREFIX}${bill.id}`,
      this.CACHE_TTL,
      JSON.stringify(bill)
    );
  }

  async invalidateBill(billId: string): Promise<void> {
    await this.redis.del(`${this.CACHE_PREFIX}${billId}`);
  }

  async getBillWithCache(
    billId: string,
    fetchFn: () => Promise<Bill>
  ): Promise<Bill> {
    // Cache'den dene
    let bill = await this.getBill(billId);
    
    if (!bill) {
      // Cache miss - DB'den çek
      bill = await fetchFn();
      
      if (bill) {
        // Cache'e kaydet
        await this.setBill(bill);
      }
    }
    
    return bill;
  }
}
```

#### ✅ Cache Invalidation

```typescript
// Ödeme yapıldığında cache'i invalidate et
async processPayment(dto: InitiatePaymentDto): Promise<Payment> {
  const payment = await this.createPayment(dto);
  
  // Cache'i temizle
  await this.billCacheService.invalidateBill(dto.billId);
  
  return payment;
}
```


### 3. Connection Pooling

#### ✅ Database Connection Pool

```typescript
// qr-payment-backend/src/database/prisma.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(private configService: ConfigService) {
    super({
      datasources: {
        db: {
          url: configService.get('DATABASE_URL')
        }
      },
      log: ['error', 'warn'],
      // Connection pool ayarları
      connectionLimit: configService.get('DATABASE_POOL_MAX', 10),
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

#### ✅ Redis Connection Pool

```typescript
// qr-payment-backend/src/redis/redis.service.ts
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;

  constructor(private configService: ConfigService) {
    this.client = new Redis({
      host: configService.get('REDIS_HOST'),
      port: configService.get('REDIS_PORT'),
      password: configService.get('REDIS_PASSWORD'),
      db: configService.get('REDIS_DB', 0),
      keyPrefix: configService.get('REDIS_KEY_PREFIX', 'qr-payment:'),
      // Connection pool ayarları
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      // Lazy connect
      lazyConnect: true
    });
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  // Redis operations
  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string): Promise<void> {
    await this.client.set(key, value);
  }

  async setex(key: string, seconds: number, value: string): Promise<void> {
    await this.client.setex(key, seconds, value);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }
}
```

---

## 🔍 Troubleshooting ve Debug

### 1. Yaygın Sorunlar ve Çözümleri

#### ❌ Problem: Overpayment Hatası

**Belirti:**
```
OverpaymentAttemptException: Cannot pay more than remaining balance
```

**Çözüm:**
```typescript
// 1. Kalan bakiyeyi kontrol et
const remainingBalance = await paymentService.calculateRemainingBalance(billId);
console.log('Remaining balance:', remainingBalance.toString());

// 2. Tüm ödemeleri listele
const payments = await paymentRepo.findByBillId(billId);
console.log('Payments:', payments);

// 3. Allocation'ları kontrol et
const allocations = await allocationRepo.findByBillId(billId);
console.log('Allocations:', allocations);
```

#### ❌ Problem: Concurrent Payment Conflict

**Belirti:**
```
Error: Could not acquire lock for bill:xxx
```

**Çözüm:**
```typescript
// Lock timeout'u artır
const lock = await this.redisService.acquireLock(
  `bill:${billId}`,
  60000 // 30 saniye yerine 60 saniye
);

// Veya retry logic ekle
async function acquireLockWithRetry(key: string, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await redisService.acquireLock(key, 30000);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(1000 * (i + 1)); // Exponential backoff
    }
  }
}
```


#### ❌ Problem: Idempotency Key Conflict

**Belirti:**
```
Unique constraint failed on idempotency_records.key_sessionId
```

**Çözüm:**
```typescript
// Bu beklenen bir davranış - aynı key ile tekrar istek gelmiş
// Mevcut kaydı döndür
const existing = await idempotencyService.findByKey(key, sessionId);
if (existing) {
  return existing.responsePayload;
}
```

#### ❌ Problem: Decimal Precision Hatası

**Belirti:**
```
Total paid (100.01) exceeds grand total (100.00)
```

**Çözüm:**
```typescript
// ❌ YANLIŞ - Float kullanımı
const total = 33.33 + 33.33 + 33.34; // 100.00000000000001

// ✅ DOĞRU - Decimal kullanımı
const total = new Decimal('33.33')
  .plus(new Decimal('33.33'))
  .plus(new Decimal('33.34')); // 100.00
```

### 2. Debug Araçları

#### ✅ Prisma Studio

```bash
# Veritabanını görsel olarak incele
npm run prisma:studio

# http://localhost:5555 adresinde açılır
```

#### ✅ Redis CLI

```bash
# Redis'e bağlan
redis-cli -h localhost -p 6379

# Tüm key'leri listele
KEYS qr-payment:*

# Bir key'in değerini oku
GET qr-payment:bill:xxx

# Lock'ları kontrol et
KEYS qr-payment:lock:*

# TTL kontrol et
TTL qr-payment:session:xxx
```

#### ✅ Database Query Logging

```typescript
// prisma.service.ts
super({
  log: [
    { emit: 'event', level: 'query' },
    { emit: 'event', level: 'error' },
    { emit: 'event', level: 'warn' }
  ]
});

this.$on('query', (e) => {
  console.log('Query: ' + e.query);
  console.log('Duration: ' + e.duration + 'ms');
});
```

---

## 📚 Referans ve Kaynaklar

### 1. Proje Dokümantasyonu

- **Ana README**: `/qr-payment-backend/README.md`
- **Kurulum Rehberi**: `/qr-payment-backend/SETUP_GUIDE.md`
- **API Dokümantasyonu**: `http://localhost:3000/api/docs` (Swagger)
- **Test Rehberi**: `/COMPLETE_TEST_GUIDE.md`
- **Debug Rehberi**: `/DEBUG_GUIDE.md`

### 2. Steering Dosyaları

- **Güvenlik Kontrol Listesi**: `/.kiro/steering/security-checklist.md`
- **Finansal İşlem Kuralları**: `/.kiro/steering/financial-rules.md`
- **Kodlama Standartları**: `/.kiro/steering/coding-standards.md`

### 3. Teknoloji Dokümantasyonları

**Backend Framework:**
- [NestJS Documentation](https://docs.nestjs.com/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

**Database & ORM:**
- [Prisma Documentation](https://www.prisma.io/docs)
- [MySQL Documentation](https://dev.mysql.com/doc/)

**Cache & Queue:**
- [Redis Documentation](https://redis.io/docs/)
- [ioredis Documentation](https://github.com/redis/ioredis)

**Validation & Security:**
- [class-validator](https://github.com/typestack/class-validator)
- [Helmet.js](https://helmetjs.github.io/)

**Financial Calculations:**
- [Decimal.js Documentation](https://mikemcl.github.io/decimal.js/)

### 4. Best Practices

**Financial Systems:**
- [Stripe API Best Practices](https://stripe.com/docs/api)
- [PCI DSS Compliance](https://www.pcisecuritystandards.org/)

**API Design:**
- [REST API Best Practices](https://restfulapi.net/)
- [OpenAPI Specification](https://swagger.io/specification/)

**Testing:**
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Best Practices](https://testingjavascript.com/)

---

## ✅ Hızlı Kontrol Listesi

### Yeni Özellik Geliştirirken

- [ ] Steering kurallarını oku (security, financial, coding)
- [ ] TypeScript strict mode uyumlu kod yaz
- [ ] Decimal kullan (float kullanma)
- [ ] Input validasyonu ekle (DTO + class-validator)
- [ ] Custom exception'lar kullan
- [ ] Transaction boundary'leri belirle
- [ ] Concurrency control ekle (locking)
- [ ] Hassas verileri maskele
- [ ] Audit log ekle
- [ ] Unit test yaz (>80% coverage)
- [ ] Integration test yaz (kritik akışlar)
- [ ] JSDoc dokümantasyonu ekle
- [ ] Swagger dokümantasyonu güncelle
- [ ] README güncelle
- [ ] Code review checklist'i kontrol et

### Production'a Deploy Öncesi

- [ ] Tüm testler geçiyor
- [ ] Linter hatasız
- [ ] TypeScript build başarılı
- [ ] Environment variable'lar ayarlandı
- [ ] Secret'lar güvenli yerde (Secrets Manager)
- [ ] Database migration'lar çalıştırıldı
- [ ] Backup stratejisi hazır
- [ ] Monitoring ve alerting aktif
- [ ] Health check endpoint'leri çalışıyor
- [ ] Rate limiting yapılandırıldı
- [ ] HTTPS/TLS aktif
- [ ] Firewall kuralları ayarlandı
- [ ] Log rotation yapılandırıldı
- [ ] Rollback planı hazır

---

## 🎯 Özet

Bu dokümantasyon, QR Ödeme Sistemi projesinin tüm güvenlik, finansal, ve kodlama standartlarını kapsamaktadır.

**Temel Prensipler:**

1. **Güvenlik Her Şeyden Önce**: Hassas veri asla loglanmaz, her input doğrulanır
2. **Para Kutsaldır**: Decimal kullan, float kullanma, her işlem denetlenir
3. **Atomiklik**: Transaction boundary'leri doğru, concurrency control var
4. **Kod Kalitesi**: TypeScript strict, test coverage >80%, dokümantasyon eksiksiz
5. **Operasyonel Mükemmellik**: Monitoring, alerting, backup, recovery hazır

**Unutma:**
- Float aritmetiği kullanma, her zaman Decimal
- Hassas verileri loglama
- Transaction olmadan finansal işlem yapma
- Lock olmadan concurrent işlem yapma
- Test yazmadan kod commit'leme

Bu rehberi takip ederek production-ready, güvenli, ve sürdürülebilir bir ödeme sistemi geliştirebilirsiniz.

---

**Son Güncelleme**: 2024
**Versiyon**: 1.0.0
**Durum**: ✅ Aktif


---

## 🏢 Restaurant Yönetimi ve Admin Paneli

### 1. Database Şeması Güncellemesi

#### ✅ Yeni Restaurant Modeli

```prisma
// prisma/schema.prisma

model Restaurant {
  id              String   @id @default(uuid())
  name            String
  slug            String   @unique  // URL-friendly name
  description     String?  @db.Text
  logo            String?  // Logo URL
  coverImage      String?  // Kapak görseli URL
  
  // Contact Info
  phone           String?
  email           String?
  website         String?
  
  // Address
  address         String?  @db.Text
  city            String?
  country         String   @default("TR")
  postalCode      String?
  
  // Business Info
  taxNumber       String?
  businessType    String?  // "restaurant", "cafe", "bar"
  
  // Settings
  currency        String   @default("TRY")
  taxRate         Decimal  @db.Decimal(5, 4) @default(0.09) // %9 KDV
  serviceChargeRate Decimal @db.Decimal(5, 4) @default(0.00)
  
  // Status
  isActive        Boolean  @default(true)
  
  // Relations
  tables          Table[]
  menuCategories  MenuCategory[]
  menuItems       MenuItem[]
  users           RestaurantUser[]
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  deletedAt       DateTime?

  @@index([slug])
  @@index([isActive])
  @@map("restaurants")
}

model MenuCategory {
  id              String   @id @default(uuid())
  restaurantId    String
  restaurant      Restaurant @relation(fields: [restaurantId], references: [id])
  
  name            String
  description     String?
  displayOrder    Int      @default(0)
  isActive        Boolean  @default(true)
  
  items           MenuItem[]
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([restaurantId, displayOrder])
  @@map("menu_categories")
}

model MenuItem {
  id              String   @id @default(uuid())
  restaurantId    String
  restaurant      Restaurant @relation(fields: [restaurantId], references: [id])
  
  categoryId      String?
  category        MenuCategory? @relation(fields: [categoryId], references: [id])
  
  name            String
  description     String?  @db.Text
  image           String?
  
  price           Decimal  @db.Decimal(10, 2)
  currency        String   @default("TRY")
  
  // Availability
  isAvailable     Boolean  @default(true)
  isPopular       Boolean  @default(false)
  
  // Dietary Info
  isVegetarian    Boolean  @default(false)
  isVegan         Boolean  @default(false)
  isGlutenFree    Boolean  @default(false)
  
  displayOrder    Int      @default(0)
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  deletedAt       DateTime?

  @@index([restaurantId, categoryId])
  @@index([isAvailable])
  @@map("menu_items")
}

model RestaurantUser {
  id              String   @id @default(uuid())
  restaurantId    String
  restaurant      Restaurant @relation(fields: [restaurantId], references: [id])
  
  email           String   @unique
  passwordHash    String
  
  firstName       String
  lastName        String
  
  role            UserRole @default(STAFF)
  
  isActive        Boolean  @default(true)
  
  lastLoginAt     DateTime?
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([restaurantId, role])
  @@index([email])
  @@map("restaurant_users")
}

enum UserRole {
  OWNER
  MANAGER
  STAFF
}

// Table modelini güncelle
model Table {
  id               String   @id @default(uuid())
  restaurantId     String
  restaurant       Restaurant @relation(fields: [restaurantId], references: [id])
  
  number           Int
  name             String?
  capacity         Int      @default(4)
  isActive         Boolean  @default(true)
  qrSecret         String   @unique
  
  bills            Bill[]
  
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  deletedAt        DateTime?

  @@unique([restaurantId, number])
  @@index([restaurantId, isActive])
  @@map("tables")
}
```


### 2. Restaurant Yönetimi API'leri

#### POST /admin/restaurants
Yeni restaurant oluştur

**Request:**
```typescript
{
  name: string;
  slug: string;              // "lezzet-restaurant"
  description?: string;
  logo?: string;
  coverImage?: string;
  
  // Contact
  phone?: string;
  email?: string;
  website?: string;
  
  // Address
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  
  // Business
  taxNumber?: string;
  businessType?: string;
  
  // Settings
  currency?: string;         // Default: "TRY"
  taxRate?: string;          // Default: "0.09" (%9)
  serviceChargeRate?: string; // Default: "0.00"
}
```

**Response:**
```typescript
{
  id: string;
  name: string;
  slug: string;
  currency: string;
  taxRate: string;
  isActive: boolean;
  createdAt: string;
}
```

**Validation:**
- ✅ Name: 3-100 karakter
- ✅ Slug: unique, lowercase, kebab-case
- ✅ Email: valid email format
- ✅ Phone: valid phone format
- ✅ TaxRate: 0-1 arası decimal
- ✅ Currency: ISO 4217 kod

---

#### GET /admin/restaurants
Tüm restaurantları listele

**Query Parameters:**
```typescript
{
  page?: number;           // Default: 1
  limit?: number;          // Default: 20
  search?: string;         // Name veya slug'da ara
  isActive?: boolean;      // Aktif/pasif filtrele
  city?: string;           // Şehre göre filtrele
}
```

**Response:**
```typescript
{
  data: Array<{
    id: string;
    name: string;
    slug: string;
    logo?: string;
    city?: string;
    isActive: boolean;
    tableCount: number;
    activeBillCount: number;
    createdAt: string;
  }>;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
```

---

#### GET /admin/restaurants/:id
Restaurant detaylarını getir

**Response:**
```typescript
{
  id: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  coverImage?: string;
  
  contact: {
    phone?: string;
    email?: string;
    website?: string;
  };
  
  address: {
    address?: string;
    city?: string;
    country: string;
    postalCode?: string;
  };
  
  business: {
    taxNumber?: string;
    businessType?: string;
  };
  
  settings: {
    currency: string;
    taxRate: string;
    serviceChargeRate: string;
  };
  
  stats: {
    tableCount: number;
    activeBillCount: number;
    totalRevenue: string;
    todayRevenue: string;
  };
  
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

---

#### PATCH /admin/restaurants/:id
Restaurant bilgilerini güncelle

**Request:**
```typescript
{
  name?: string;
  description?: string;
  logo?: string;
  coverImage?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  taxRate?: string;
  serviceChargeRate?: string;
  isActive?: boolean;
}
```

**Response:**
```typescript
{
  id: string;
  name: string;
  updatedAt: string;
}
```

---

#### DELETE /admin/restaurants/:id
Restaurant'ı soft delete yap

**Response:**
```typescript
{
  id: string;
  deletedAt: string;
}
```


### 3. Masa Yönetimi API'leri

#### POST /admin/restaurants/:restaurantId/tables
Yeni masa oluştur

**Request:**
```typescript
{
  number: number;          // Masa numarası
  name?: string;           // "VIP Masa", "Pencere Kenarı"
  capacity: number;        // Kişi kapasitesi
}
```

**Response:**
```typescript
{
  id: string;
  restaurantId: string;
  number: number;
  name?: string;
  capacity: number;
  qrSecret: string;
  isActive: boolean;
  createdAt: string;
}
```

---

#### GET /admin/restaurants/:restaurantId/tables
Restaurant'ın tüm masalarını listele

**Response:**
```typescript
{
  data: Array<{
    id: string;
    number: number;
    name?: string;
    capacity: number;
    isActive: boolean;
    currentBill?: {
      id: string;
      status: string;
      grandTotal: string;
      remainingBalance: string;
    };
    qrCodeUrl: string;
  }>;
}
```

---

#### PATCH /admin/restaurants/:restaurantId/tables/:tableId
Masa bilgilerini güncelle

**Request:**
```typescript
{
  number?: number;
  name?: string;
  capacity?: number;
  isActive?: boolean;
}
```

---

#### POST /admin/restaurants/:restaurantId/tables/:tableId/qr
Masa için yeni QR token oluştur

**Request:**
```typescript
{
  expiresInMinutes?: number;  // Default: 60
}
```

**Response:**
```typescript
{
  qrToken: string;
  qrCodeUrl: string;
  qrCodeImage: string;        // Base64 QR kod görseli
  expiresAt: string;
}
```


### 4. Menü Yönetimi API'leri

#### POST /admin/restaurants/:restaurantId/menu/categories
Menü kategorisi oluştur

**Request:**
```typescript
{
  name: string;              // "Ana Yemekler", "İçecekler"
  description?: string;
  displayOrder?: number;     // Sıralama için
}
```

**Response:**
```typescript
{
  id: string;
  restaurantId: string;
  name: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
}
```

---

#### GET /admin/restaurants/:restaurantId/menu/categories
Tüm kategorileri listele

**Response:**
```typescript
{
  data: Array<{
    id: string;
    name: string;
    description?: string;
    displayOrder: number;
    itemCount: number;
    isActive: boolean;
  }>;
}
```

---

#### POST /admin/restaurants/:restaurantId/menu/items
Menü ürünü oluştur

**Request:**
```typescript
{
  categoryId?: string;
  name: string;
  description?: string;
  image?: string;
  price: string;             // Decimal as string
  
  // Availability
  isAvailable?: boolean;
  isPopular?: boolean;
  
  // Dietary
  isVegetarian?: boolean;
  isVegan?: boolean;
  isGlutenFree?: boolean;
  
  displayOrder?: number;
}
```

**Response:**
```typescript
{
  id: string;
  restaurantId: string;
  categoryId?: string;
  name: string;
  price: string;
  currency: string;
  isAvailable: boolean;
  createdAt: string;
}
```

**Validation:**
- ✅ Name: 2-200 karakter
- ✅ Price: Pozitif decimal
- ✅ Image: Valid URL veya base64

---

#### GET /admin/restaurants/:restaurantId/menu/items
Tüm menü ürünlerini listele

**Query Parameters:**
```typescript
{
  categoryId?: string;
  search?: string;
  isAvailable?: boolean;
  isPopular?: boolean;
  page?: number;
  limit?: number;
}
```

**Response:**
```typescript
{
  data: Array<{
    id: string;
    name: string;
    description?: string;
    image?: string;
    price: string;
    currency: string;
    category?: {
      id: string;
      name: string;
    };
    isAvailable: boolean;
    isPopular: boolean;
    displayOrder: number;
  }>;
  meta: {
    total: number;
    page: number;
    limit: number;
  };
}
```

---

#### PATCH /admin/restaurants/:restaurantId/menu/items/:itemId
Menü ürünü güncelle

**Request:**
```typescript
{
  name?: string;
  description?: string;
  image?: string;
  price?: string;
  categoryId?: string;
  isAvailable?: boolean;
  isPopular?: boolean;
  displayOrder?: number;
}
```

---

#### DELETE /admin/restaurants/:restaurantId/menu/items/:itemId
Menü ürünü sil (soft delete)

**Response:**
```typescript
{
  id: string;
  deletedAt: string;
}
```


### 5. Hesap (Bill) Yönetimi API'leri

#### POST /admin/restaurants/:restaurantId/bills
Yeni hesap oluştur

**Request:**
```typescript
{
  tableId: string;
  items: Array<{
    menuItemId: string;      // Menüden seçilen ürün
    quantity: number;
    customPrice?: string;    // Özel fiyat (opsiyonel)
    note?: string;           // "Az acılı", "Soğansız"
  }>;
  
  // Overrides (opsiyonel)
  customTaxRate?: string;
  customServiceCharge?: string;
  discount?: string;
  discountReason?: string;
}
```

**Response:**
```typescript
{
  id: string;
  restaurantId: string;
  tableId: string;
  tableNumber: number;
  status: "OPEN";
  
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    unitPrice: string;
    total: string;
  }>;
  
  subtotal: string;
  taxAmount: string;
  serviceCharge: string;
  discount: string;
  grandTotal: string;
  
  currency: string;
  createdAt: string;
}
```

**Business Logic:**
```typescript
// Hesaplama sırası
1. Her ürün için: subtotal = unitPrice * quantity
2. Toplam subtotal = sum(item subtotals)
3. Discount uygula: subtotal = subtotal - discount
4. Tax hesapla: taxAmount = subtotal * taxRate
5. Service charge hesapla: serviceCharge = subtotal * serviceChargeRate
6. Grand total: grandTotal = subtotal + taxAmount + serviceCharge
```

---

#### GET /admin/restaurants/:restaurantId/bills
Restaurant'ın tüm hesaplarını listele

**Query Parameters:**
```typescript
{
  status?: "OPEN" | "PARTIALLY_PAID" | "PAID" | "CANCELED";
  tableId?: string;
  dateFrom?: string;         // ISO 8601
  dateTo?: string;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "grandTotal";
  sortOrder?: "asc" | "desc";
}
```

**Response:**
```typescript
{
  data: Array<{
    id: string;
    tableNumber: number;
    status: string;
    grandTotal: string;
    remainingBalance: string;
    paidAmount: string;
    itemCount: number;
    paymentCount: number;
    createdAt: string;
    closedAt?: string;
  }>;
  meta: {
    total: number;
    page: number;
    limit: number;
    summary: {
      totalRevenue: string;
      openBills: number;
      paidBills: number;
      averageBillAmount: string;
    };
  };
}
```

---

#### GET /admin/restaurants/:restaurantId/bills/:billId
Hesap detaylarını getir

**Response:**
```typescript
{
  id: string;
  restaurantId: string;
  restaurant: {
    id: string;
    name: string;
  };
  table: {
    id: string;
    number: number;
    name?: string;
  };
  
  status: string;
  version: number;
  
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    unitPrice: string;
    subtotal: string;
    taxAmount: string;
    total: string;
    paidQuantity: number;
    remainingQuantity: number;
    note?: string;
  }>;
  
  subtotal: string;
  taxRate: string;
  taxAmount: string;
  serviceCharge: string;
  discount: string;
  grandTotal: string;
  
  paidAmount: string;
  remainingBalance: string;
  
  payments: Array<{
    id: string;
    amount: string;
    status: string;
    type: string;
    createdAt: string;
    completedAt?: string;
  }>;
  
  sessions: Array<{
    id: string;
    ipAddress?: string;
    createdAt: string;
    expiresAt: string;
  }>;
  
  currency: string;
  openedAt: string;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
}
```

---

#### PATCH /admin/restaurants/:restaurantId/bills/:billId
Hesap güncelle (ürün ekle/çıkar)

**Request:**
```typescript
{
  addItems?: Array<{
    menuItemId: string;
    quantity: number;
    customPrice?: string;
    note?: string;
  }>;
  
  removeItems?: Array<{
    billItemId: string;
    quantity: number;        // Kısmi silme için
  }>;
  
  updateItems?: Array<{
    billItemId: string;
    quantity?: number;
    note?: string;
  }>;
  
  discount?: string;
  discountReason?: string;
}
```

**Validation:**
- ✅ Sadece OPEN veya PARTIALLY_PAID hesaplar güncellenebilir
- ✅ Ödenmiş ürünler silinemez
- ✅ Miktar azaltılırken paidQuantity kontrol edilir

---

#### POST /admin/restaurants/:restaurantId/bills/:billId/cancel
Hesabı iptal et

**Request:**
```typescript
{
  reason: string;            // İptal nedeni
  refundPayments?: boolean;  // Ödemeleri iade et
}
```

**Response:**
```typescript
{
  id: string;
  status: "CANCELED";
  canceledAt: string;
  cancelReason: string;
  refundedPayments: Array<{
    paymentId: string;
    amount: string;
    refundedAt: string;
  }>;
}
```


### 6. Ödeme Yönetimi ve Raporlama API'leri

#### GET /admin/restaurants/:restaurantId/payments
Tüm ödemeleri listele

**Query Parameters:**
```typescript
{
  status?: "SUCCESS" | "FAILED" | "PENDING" | "CANCELED";
  type?: "FULL" | "REMAINING" | "SPLIT_EQUALLY" | "SELECTED_ITEMS" | "CUSTOM";
  billId?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: string;
  maxAmount?: string;
  page?: number;
  limit?: number;
}
```

**Response:**
```typescript
{
  data: Array<{
    id: string;
    billId: string;
    tableNumber: number;
    amount: string;
    currency: string;
    status: string;
    type: string;
    providerPaymentId?: string;
    createdAt: string;
    completedAt?: string;
  }>;
  meta: {
    total: number;
    page: number;
    limit: number;
    summary: {
      totalAmount: string;
      successCount: number;
      failedCount: number;
      averageAmount: string;
    };
  };
}
```

---

#### GET /admin/restaurants/:restaurantId/payments/:paymentId
Ödeme detayları

**Response:**
```typescript
{
  id: string;
  bill: {
    id: string;
    tableNumber: number;
    grandTotal: string;
  };
  
  session: {
    id: string;
    ipAddress?: string;
    userAgent?: string;
  };
  
  type: string;
  status: string;
  amount: string;
  currency: string;
  
  splitCount?: number;
  
  provider: {
    name: string;
    paymentId?: string;
    redirectUrl?: string;
  };
  
  allocations: Array<{
    itemId: string;
    itemName: string;
    quantity: number;
    amount: string;
  }>;
  
  attempts: Array<{
    attemptNumber: number;
    status: string;
    errorCode?: string;
    errorMessage?: string;
    duration?: number;
    createdAt: string;
  }>;
  
  metadata?: any;
  
  initiatedAt?: string;
  completedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}
```

---

#### POST /admin/restaurants/:restaurantId/payments/:paymentId/refund
Ödeme iadesi

**Request:**
```typescript
{
  amount?: string;           // Kısmi iade için, yoksa tam iade
  reason: string;
}
```

**Response:**
```typescript
{
  paymentId: string;
  refundId: string;
  amount: string;
  status: "REFUNDED";
  refundedAt: string;
}
```

**Business Logic:**
```typescript
// İade kuralları
1. Sadece SUCCESS durumundaki ödemeler iade edilebilir
2. Kısmi iade: amount <= original payment amount
3. Tam iade: tüm allocation'lar geri alınır
4. Bill status güncellenir (PAID → PARTIALLY_PAID veya OPEN)
5. Audit log kaydedilir
```


### 7. Dashboard ve Raporlama API'leri

#### GET /admin/restaurants/:restaurantId/dashboard
Ana dashboard verileri

**Query Parameters:**
```typescript
{
  period?: "today" | "week" | "month" | "year";
  dateFrom?: string;
  dateTo?: string;
}
```

**Response:**
```typescript
{
  overview: {
    totalRevenue: string;
    totalOrders: number;
    averageOrderValue: string;
    successRate: string;      // Başarılı ödeme oranı
  };
  
  revenueByDay: Array<{
    date: string;
    revenue: string;
    orderCount: number;
  }>;
  
  paymentsByType: Array<{
    type: string;
    count: number;
    amount: string;
    percentage: string;
  }>;
  
  topItems: Array<{
    itemId: string;
    name: string;
    quantity: number;
    revenue: string;
  }>;
  
  activeTables: Array<{
    tableId: string;
    tableNumber: number;
    billId: string;
    grandTotal: string;
    remainingBalance: string;
    duration: number;         // Dakika cinsinden
  }>;
  
  recentPayments: Array<{
    id: string;
    tableNumber: number;
    amount: string;
    status: string;
    createdAt: string;
  }>;
}
```

---

#### GET /admin/restaurants/:restaurantId/reports/revenue
Gelir raporu

**Query Parameters:**
```typescript
{
  dateFrom: string;          // Required
  dateTo: string;            // Required
  groupBy?: "day" | "week" | "month";
  includeRefunds?: boolean;
}
```

**Response:**
```typescript
{
  period: {
    from: string;
    to: string;
  };
  
  summary: {
    totalRevenue: string;
    totalOrders: number;
    totalRefunds: string;
    netRevenue: string;
    averageOrderValue: string;
    
    byPaymentType: Array<{
      type: string;
      count: number;
      amount: string;
    }>;
    
    byStatus: Array<{
      status: string;
      count: number;
      amount: string;
    }>;
  };
  
  timeline: Array<{
    date: string;
    revenue: string;
    orders: number;
    refunds: string;
    netRevenue: string;
  }>;
  
  topTables: Array<{
    tableNumber: number;
    orderCount: number;
    revenue: string;
  }>;
}
```

---

#### GET /admin/restaurants/:restaurantId/reports/items
Ürün satış raporu

**Query Parameters:**
```typescript
{
  dateFrom: string;
  dateTo: string;
  categoryId?: string;
  sortBy?: "quantity" | "revenue";
  limit?: number;
}
```

**Response:**
```typescript
{
  period: {
    from: string;
    to: string;
  };
  
  items: Array<{
    itemId: string;
    name: string;
    category?: string;
    quantitySold: number;
    revenue: string;
    averagePrice: string;
    percentageOfTotal: string;
  }>;
  
  categories: Array<{
    categoryId: string;
    name: string;
    itemCount: number;
    revenue: string;
  }>;
}
```

---

#### GET /admin/restaurants/:restaurantId/reports/tables
Masa performans raporu

**Query Parameters:**
```typescript
{
  dateFrom: string;
  dateTo: string;
}
```

**Response:**
```typescript
{
  tables: Array<{
    tableId: string;
    tableNumber: number;
    
    totalOrders: number;
    totalRevenue: string;
    averageOrderValue: string;
    
    averageDuration: number;  // Dakika
    turnoverRate: number;     // Günlük ortalama kullanım
    
    peakHours: Array<{
      hour: number;
      orderCount: number;
    }>;
  }>;
}
```

---

#### GET /admin/restaurants/:restaurantId/reports/export
Rapor export (CSV/Excel)

**Query Parameters:**
```typescript
{
  type: "revenue" | "items" | "payments" | "tables";
  format: "csv" | "xlsx";
  dateFrom: string;
  dateTo: string;
}
```

**Response:**
```
Content-Type: application/octet-stream
Content-Disposition: attachment; filename="revenue-report-2024-01.xlsx"

[Binary file data]
```


### 8. Kullanıcı Yönetimi API'leri

#### POST /admin/restaurants/:restaurantId/users
Yeni kullanıcı oluştur

**Request:**
```typescript
{
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: "OWNER" | "MANAGER" | "STAFF";
}
```

**Response:**
```typescript
{
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}
```

**Validation:**
- ✅ Email: unique, valid format
- ✅ Password: min 8 karakter, en az 1 büyük harf, 1 rakam
- ✅ Role: enum değeri

---

#### POST /admin/auth/login
Admin login

**Request:**
```typescript
{
  email: string;
  password: string;
}
```

**Response:**
```typescript
{
  accessToken: string;       // JWT token
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    restaurant: {
      id: string;
      name: string;
      slug: string;
    };
  };
  expiresIn: number;         // Seconds
}
```

**JWT Payload:**
```typescript
{
  sub: string;               // User ID
  email: string;
  role: string;
  restaurantId: string;
  iat: number;
  exp: number;
}
```

---

#### POST /admin/auth/refresh
Token yenileme

**Request:**
```typescript
{
  refreshToken: string;
}
```

**Response:**
```typescript
{
  accessToken: string;
  expiresIn: number;
}
```

---

#### GET /admin/restaurants/:restaurantId/users
Kullanıcıları listele

**Response:**
```typescript
{
  data: Array<{
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    isActive: boolean;
    lastLoginAt?: string;
    createdAt: string;
  }>;
}
```

---

#### PATCH /admin/restaurants/:restaurantId/users/:userId
Kullanıcı güncelle

**Request:**
```typescript
{
  firstName?: string;
  lastName?: string;
  role?: string;
  isActive?: boolean;
}
```

---

#### DELETE /admin/restaurants/:restaurantId/users/:userId
Kullanıcı sil

**Response:**
```typescript
{
  id: string;
  deletedAt: string;
}
```


### 9. Admin Paneli - Frontend Yapısı

#### 📱 Sayfa Yapısı

```
admin-panel/
├── /login                          # Login sayfası
├── /dashboard                      # Ana dashboard
├── /restaurants
│   ├── /list                       # Restaurant listesi
│   ├── /create                     # Yeni restaurant
│   ├── /:id/edit                   # Restaurant düzenle
│   └── /:id
│       ├── /overview               # Genel bakış
│       ├── /tables                 # Masa yönetimi
│       ├── /menu                   # Menü yönetimi
│       │   ├── /categories         # Kategoriler
│       │   └── /items              # Ürünler
│       ├── /bills                  # Hesaplar
│       │   ├── /active             # Aktif hesaplar
│       │   ├── /history            # Geçmiş
│       │   └── /:billId            # Hesap detayı
│       ├── /payments               # Ödemeler
│       │   ├── /list               # Ödeme listesi
│       │   └── /:paymentId         # Ödeme detayı
│       ├── /reports                # Raporlar
│       │   ├── /revenue            # Gelir raporu
│       │   ├── /items              # Ürün raporu
│       │   └── /tables             # Masa raporu
│       └── /settings               # Ayarlar
│           ├── /general            # Genel ayarlar
│           ├── /users              # Kullanıcılar
│           └── /integrations       # Entegrasyonlar
```

---

#### 🎨 Dashboard Bileşenleri

**Ana Dashboard:**
```typescript
// components/Dashboard/Overview.tsx
interface DashboardProps {
  restaurantId: string;
  period: 'today' | 'week' | 'month';
}

// Gösterilecek kartlar:
- Toplam Gelir (bugün/hafta/ay)
- Toplam Sipariş Sayısı
- Ortalama Hesap Tutarı
- Başarı Oranı (%)

// Grafikler:
- Günlük gelir grafiği (line chart)
- Ödeme tipi dağılımı (pie chart)
- En çok satan ürünler (bar chart)

// Tablolar:
- Aktif masalar (real-time)
- Son ödemeler
```

**Masa Yönetimi:**
```typescript
// components/Tables/TableGrid.tsx
interface TableCardProps {
  table: {
    id: string;
    number: number;
    capacity: number;
    isActive: boolean;
    currentBill?: {
      id: string;
      grandTotal: string;
      remainingBalance: string;
      duration: number;
    };
  };
}

// Özellikler:
- Grid layout (responsive)
- Masa durumu göstergesi (boş/dolu/ödeme bekliyor)
- QR kod gösterme/yazdırma
- Hızlı hesap oluşturma
- Masa düzenleme
```

**Menü Yönetimi:**
```typescript
// components/Menu/MenuManager.tsx

// Kategoriler:
- Drag & drop sıralama
- Kategori ekleme/düzenleme/silme
- Kategori başına ürün sayısı

// Ürünler:
- Tablo görünümü
- Filtreleme (kategori, durum, fiyat)
- Arama
- Toplu işlemler (aktif/pasif yapma)
- Görsel yükleme
- Fiyat geçmişi
```

**Hesap Yönetimi:**
```typescript
// components/Bills/BillDetail.tsx

// Hesap detayı:
- Masa bilgisi
- Ürün listesi (miktar, fiyat, durum)
- Ödeme geçmişi
- Kalan bakiye
- Ürün ekleme/çıkarma
- İndirim uygulama
- Hesap iptal etme
- Yazdırma (PDF)

// Aktif hesaplar:
- Real-time güncelleme
- Süre göstergesi
- Hızlı ödeme alma
- Toplu işlemler
```

**Ödeme Yönetimi:**
```typescript
// components/Payments/PaymentList.tsx

// Özellikler:
- Filtreleme (durum, tip, tarih, tutar)
- Arama (ödeme ID, masa no)
- Export (CSV, Excel)
- Ödeme detayı modal
- İade işlemi
- Ödeme geçmişi grafiği
```

**Raporlama:**
```typescript
// components/Reports/RevenueReport.tsx

// Gelir raporu:
- Tarih aralığı seçimi
- Gruplama (gün/hafta/ay)
- Karşılaştırma (önceki dönem)
- Grafik görünümü
- Export (PDF, Excel)

// Ürün raporu:
- En çok satanlar
- Kategori bazlı analiz
- Trend analizi
- Stok önerileri

// Masa raporu:
- Masa performansı
- Doluluk oranı
- Ortalama süre
- Peak saatler
```

---

#### 🔐 Yetkilendirme Matrisi

| Özellik | OWNER | MANAGER | STAFF |
|---------|-------|---------|-------|
| Dashboard görüntüleme | ✅ | ✅ | ✅ |
| Restaurant ayarları | ✅ | ❌ | ❌ |
| Masa ekleme/silme | ✅ | ✅ | ❌ |
| Menü yönetimi | ✅ | ✅ | ❌ |
| Hesap oluşturma | ✅ | ✅ | ✅ |
| Hesap düzenleme | ✅ | ✅ | ✅ |
| Hesap iptal | ✅ | ✅ | ❌ |
| Ödeme görüntüleme | ✅ | ✅ | ✅ |
| Ödeme iadesi | ✅ | ✅ | ❌ |
| Raporlar | ✅ | ✅ | ❌ |
| Kullanıcı yönetimi | ✅ | ❌ | ❌ |

---

#### 🎯 Real-time Özellikler

**WebSocket Events:**
```typescript
// Socket.IO kullanımı

// Server → Client events
'bill:created'              // Yeni hesap oluşturuldu
'bill:updated'              // Hesap güncellendi
'bill:closed'               // Hesap kapatıldı
'payment:initiated'         // Ödeme başlatıldı
'payment:completed'         // Ödeme tamamlandı
'payment:failed'            // Ödeme başarısız
'table:occupied'            // Masa doldu
'table:available'           // Masa boşaldı

// Client → Server events
'subscribe:restaurant'      // Restaurant'a abone ol
'unsubscribe:restaurant'    // Abonelikten çık

// Kullanım örneği:
socket.on('payment:completed', (data) => {
  // Dashboard'u güncelle
  updateDashboard();
  // Bildirim göster
  showNotification('Ödeme alındı', data.amount);
  // Masa durumunu güncelle
  updateTableStatus(data.tableId);
});
```

---

#### 📊 UI/UX Gereksinimleri

**Responsive Design:**
- Desktop: 1920x1080 (primary)
- Tablet: 768x1024
- Mobile: 375x667 (limited features)

**Tema:**
- Light mode (default)
- Dark mode (optional)
- Marka renkleri özelleştirilebilir

**Performans:**
- Initial load: < 2 saniye
- Page transition: < 300ms
- Real-time update: < 100ms latency

**Accessibility:**
- WCAG 2.1 Level AA uyumlu
- Keyboard navigation
- Screen reader desteği
- High contrast mode

**Tarayıcı Desteği:**
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+


### 10. Müşteri Ödeme Akışı (Güncellenmiş)

#### Tam Ödeme Akışı

```
1. QR Kod Tarama
   ↓
2. Restaurant ve Hesap Bilgilerini Görüntüleme
   - Restaurant adı, logo
   - Masa numarası
   - Ürün listesi (ad, miktar, fiyat)
   - Toplam tutar
   - Kalan bakiye
   ↓
3. Ödeme Seçenekleri
   a) Tümünü Öde (FULL)
   b) Kalan Bakiyeyi Öde (REMAINING)
   c) Seçili Ürünleri Öde (SELECTED_ITEMS)
   d) Eşit Böl (SPLIT_EQUALLY)
   e) Özel Tutar (CUSTOM_AMOUNT)
   ↓
4. Ödeme Detayları
   - Seçilen ödeme tipine göre hesaplama
   - Alt toplam, vergi, servis ücreti gösterimi
   - Ödeme teklifi (quote) alma
   ↓
5. Kart Bilgileri
   - Kart numarası
   - Son kullanma tarihi
   - CVV
   - Kart sahibi adı
   ↓
6. Ödeme İşlemi
   - Provider'a gönderme
   - 3D Secure (gerekirse)
   - Sonuç bekleme
   ↓
7. Sonuç Ekranı
   - Başarılı: Teşekkür mesajı, fiş
   - Başarısız: Hata mesajı, tekrar deneme
```

---

#### Seçili Ürün Ödemesi API'si

**POST /public/payments/quote**
```typescript
{
  billId: string;
  type: "SELECTED_ITEMS";
  selectedItems: Array<{
    itemId: string;
    quantity: number;        // Kısmi ödeme için
  }>;
}
```

**Response:**
```typescript
{
  amount: string;
  currency: string;
  breakdown: {
    subtotal: string;
    tax: string;
    serviceCharge: string;
  };
  items: Array<{
    itemId: string;
    name: string;
    quantity: number;
    unitPrice: string;
    amount: string;
  }>;
}
```

**POST /public/payments/initiate**
```typescript
{
  billId: string;
  type: "SELECTED_ITEMS";
  amount: string;
  cardToken: string;
  selectedItems: Array<{
    itemId: string;
    quantity: number;
  }>;
}
```

---

#### Eşit Bölme API'si

**POST /public/payments/quote**
```typescript
{
  billId: string;
  type: "SPLIT_EQUALLY";
  numberOfPeople: number;    // 2-10 arası
}
```

**Response:**
```typescript
{
  totalAmount: string;
  numberOfPeople: number;
  amountPerPerson: string;
  lastPersonAmount: string;  // Yuvarlama farkı için
  currency: string;
  breakdown: {
    subtotal: string;
    tax: string;
    serviceCharge: string;
  };
}
```

**POST /public/payments/initiate**
```typescript
{
  billId: string;
  type: "SPLIT_EQUALLY";
  amount: string;            // Kişi başı tutar
  cardToken: string;
  numberOfPeople: number;
  personIndex: number;       // 1-based (1, 2, 3...)
}
```

**Business Logic:**
```typescript
// Eşit bölme hesaplama
const totalAmount = new Decimal('100.00');
const numberOfPeople = 3;

// Kişi başı tutar (aşağı yuvarla)
const perPerson = totalAmount
  .dividedBy(numberOfPeople)
  .toDecimalPlaces(2, Decimal.ROUND_DOWN);
// perPerson = 33.33

// Son kişi kalanı alır
const lastPerson = totalAmount
  .minus(perPerson.times(numberOfPeople - 1));
// lastPerson = 100.00 - (33.33 * 2) = 33.34

// Allocation: Tüm ürünlere orantılı dağıt
```

---

#### Özel Tutar API'si

**POST /public/payments/quote**
```typescript
{
  billId: string;
  type: "CUSTOM_AMOUNT";
  amount: string;            // Kullanıcının girdiği tutar
}
```

**Validation:**
```typescript
// Özel tutar kuralları
1. amount > 0
2. amount <= remainingBalance
3. amount >= MIN_PAYMENT_AMOUNT (1.00 TRY)
```

**Response:**
```typescript
{
  amount: string;
  currency: string;
  remainingBalance: string;
  breakdown: {
    subtotal: string;
    tax: string;
    serviceCharge: string;
  };
  allocatedItems: Array<{
    itemId: string;
    name: string;
    allocatedQuantity: number;  // Kısmi olabilir
    amount: string;
  }>;
}
```

**POST /public/payments/initiate**
```typescript
{
  billId: string;
  type: "CUSTOM_AMOUNT";
  amount: string;
  cardToken: string;
}
```

**Allocation Strategy:**
```typescript
// FIFO (First In First Out) stratejisi
// Ürünleri sırayla öde, son ürün kısmi ödenebilir

// Örnek:
// Ürün 1: 50 TRY (kalan: 50)
// Ürün 2: 30 TRY (kalan: 30)
// Ürün 3: 20 TRY (kalan: 20)
// Özel tutar: 70 TRY

// Allocation:
// Ürün 1: 50 TRY (tam)
// Ürün 2: 20 TRY (kısmi, 30'dan 20'si)
// Toplam: 70 TRY
```

---

### 11. API Güvenlik ve Rate Limiting (Güncellenmiş)

#### Rate Limit Tablosu

| Endpoint | Limit | Süre | Açıklama |
|----------|-------|------|----------|
| POST /qr/validate | 10 | 1 dk | QR spam önleme |
| GET /bills/:id | 30 | 1 dk | Normal kullanım |
| POST /payments/quote | 30 | 1 dk | Hesaplama |
| POST /payments/initiate | 5 | 15 dk | Kritik - ödeme |
| GET /payments/:id/status | 30 | 1 dk | Polling |
| POST /admin/restaurants | 10 | 1 saat | Admin |
| POST /admin/bills | 100 | 1 saat | Admin |
| GET /admin/dashboard | 60 | 1 dk | Dashboard |

#### Admin API Authentication

**JWT Token:**
```typescript
// Header
Authorization: Bearer <jwt-token>

// Token payload
{
  sub: string;               // User ID
  email: string;
  role: "OWNER" | "MANAGER" | "STAFF";
  restaurantId: string;
  iat: number;
  exp: number;               // 24 saat
}
```

**Permission Check:**
```typescript
// Guard örneği
@UseGuards(JwtAuthGuard, RoleGuard)
@Roles('OWNER', 'MANAGER')
@Delete('/restaurants/:id')
async deleteRestaurant() {
  // Sadece OWNER ve MANAGER erişebilir
}
```

---

### 12. Deployment Checklist (Güncellenmiş)

#### Database Migration

```bash
# 1. Restaurant modeli ekle
npx prisma migrate dev --name add_restaurant_model

# 2. Menu modelleri ekle
npx prisma migrate dev --name add_menu_models

# 3. User modeli ekle
npx prisma migrate dev --name add_restaurant_users

# 4. Table modelini güncelle
npx prisma migrate dev --name update_table_with_restaurant

# 5. Production'a deploy
npx prisma migrate deploy
```

#### Environment Variables (Yeni)

```bash
# Admin JWT
ADMIN_JWT_SECRET=your-admin-jwt-secret
ADMIN_JWT_EXPIRATION=24h

# File Upload
MAX_FILE_SIZE=5242880              # 5MB
ALLOWED_IMAGE_TYPES=jpg,jpeg,png,webp
UPLOAD_DESTINATION=uploads/

# WebSocket
WEBSOCKET_ENABLED=true
WEBSOCKET_PORT=3001

# Email (opsiyonel)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-password

# Report Export
REPORT_TEMP_DIR=/tmp/reports
```

---

### 13. Test Senaryoları (Güncellenmiş)

#### Restaurant Yönetimi Testleri

```typescript
describe('Restaurant Management', () => {
  it('should create restaurant with valid data', async () => {
    const restaurant = await createRestaurant({
      name: 'Test Restaurant',
      slug: 'test-restaurant',
      currency: 'TRY',
      taxRate: '0.09'
    });
    
    expect(restaurant.id).toBeDefined();
    expect(restaurant.slug).toBe('test-restaurant');
  });
  
  it('should reject duplicate slug', async () => {
    await expect(
      createRestaurant({ slug: 'existing-slug' })
    ).rejects.toThrow('Slug already exists');
  });
});
```

#### Menü Yönetimi Testleri

```typescript
describe('Menu Management', () => {
  it('should create menu item with price', async () => {
    const item = await createMenuItem({
      name: 'Burger',
      price: '45.00',
      categoryId: 'category-id'
    });
    
    expect(item.price).toBe('45.00');
  });
  
  it('should calculate bill with menu items', async () => {
    const bill = await createBill({
      items: [
        { menuItemId: 'item-1', quantity: 2 },
        { menuItemId: 'item-2', quantity: 1 }
      ]
    });
    
    expect(bill.grandTotal).toBeDefined();
  });
});
```

#### Ödeme Bölme Testleri

```typescript
describe('Split Payment', () => {
  it('should split equally among 3 people', async () => {
    const quote = await getPaymentQuote({
      type: 'SPLIT_EQUALLY',
      numberOfPeople: 3
    });
    
    expect(quote.amountPerPerson).toBe('33.33');
    expect(quote.lastPersonAmount).toBe('33.34');
  });
  
  it('should pay for selected items', async () => {
    const quote = await getPaymentQuote({
      type: 'SELECTED_ITEMS',
      selectedItems: [
        { itemId: 'item-1', quantity: 1 }
      ]
    });
    
    expect(quote.items).toHaveLength(1);
  });
});
```

---

**Son Güncelleme**: 2024
**Versiyon**: 2.0.0
**Durum**: ✅ Restaurant Yönetimi ve Admin Paneli Eklendi

