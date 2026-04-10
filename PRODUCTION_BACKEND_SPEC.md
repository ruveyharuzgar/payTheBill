# Production-Grade QR Payment Backend System

## Proje Özeti

Bu doküman, production'a çıkacak, yüksek güvenlikli, hataya dayanıklı QR tabanlı masa ödeme sisteminin tam teknik spesifikasyonunu içerir.

## Teknoloji Stack

- **Runtime**: Node.js
- **Language**: TypeScript (strict mode)
- **Framework**: NestJS
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Cache/Lock**: Redis
- **Queue**: BullMQ
- **Validation**: class-validator + Zod
- **Logging**: Structured JSON (Winston/Pino)
- **Testing**: Jest (unit + integration + e2e)
- **Containerization**: Docker + Docker Compose

## Mimari Prensipler

### 1. Clean Architecture / Modular Monolith
- Domain-driven design yaklaşımı
- Katman ayrımı: Controller → DTO → Service → Domain → Repository → Infrastructure
- SOLID prensipleri
- Test edilebilir kod
- Provider abstraction

### 2. Finansal İşlem Güvenliği
- Decimal-based monetary calculations (NO FLOAT)
- Transaction management
- Optimistic/Pessimistic locking
- Idempotency support
- Audit trail
- PCI compliance considerations

### 3. Concurrency Control
- Race condition prevention
- Distributed locking (Redis)
- Optimistic locking (version field)
- Database-level constraints
- Overpayment prevention

## Domain Model

### Core Entities


#### Table
- Restoranda fiziksel masa
- QR token generation
- Active bill tracking

#### Bill
- Açık hesap
- Status: OPEN, PARTIALLY_PAID, PAID, LOCKED, CANCELED
- Items collection
- Total calculations
- Remaining balance tracking

#### BillItem
- Hesaptaki her ürün
- Quantity, unit price, tax
- Remaining payable quantity
- Payment allocation tracking

#### Payment
- Ana finansal kayıt
- Type: FULL, SPLIT_EQUALLY, SELECTED_ITEMS, REMAINING, CUSTOM
- Status: CREATED, INITIATED, REQUIRES_ACTION, PENDING, SUCCESS, FAILED, CANCELED, EXPIRED
- Amount, currency
- Idempotency key

#### PaymentAttempt
- Provider çağrı geçmişi
- Request/response logging
- Retry tracking
- Error details

#### PaymentAllocation
- Hangi payment hangi item'ı kapattı
- Quantity tracking
- Proportional distribution

#### CustomerSession
- QR okutma sonrası temporary session
- Security token
- Expiration

#### QRToken
- Masa için güvenli token
- Signed/encrypted
- Expiration
- Replay prevention

#### WebhookEvent
- Provider callback kayıtları
- Raw payload storage
- Processing status
- Idempotent handling

#### IdempotencyRecord
- Duplicate request prevention
- Key + scope
- Response caching

#### AuditLog
- Tüm kritik işlemler
- User actions
- System events
- Sensitive data masking

## State Machines

### Bill Status Flow

```
OPEN → PARTIALLY_PAID → PAID
  ↓           ↓            ↓
LOCKED    LOCKED       LOCKED
  ↓           ↓            ↓
CANCELED  CANCELED     CANCELED
```

### Payment Status Flow
```
CREATED → INITIATED → REQUIRES_ACTION → PENDING → SUCCESS
                ↓            ↓            ↓
              FAILED      FAILED      FAILED
                ↓            ↓            ↓
              EXPIRED    EXPIRED      EXPIRED
                ↓            ↓            ↓
             CANCELED   CANCELED     CANCELED
```

## Kritik İş Kuralları

### 1. QR Token Security
- Signed JWT token with table reference
- Short expiration (15-30 min)
- One-time use or rate-limited
- Replay attack prevention
- Invalid/expired token handling

### 2. Concurrent Payment Prevention
- Redis distributed lock per bill
- Lock timeout: 30 seconds
- Optimistic locking with version field
- Database-level unique constraints
- Conflict detection and user feedback

### 3. Overpayment Prevention
- Real-time remaining balance calculation
- Atomic balance updates
- Transaction isolation level: SERIALIZABLE for critical ops
- Pre-payment validation
- Post-payment verification

### 4. Payment Types Implementation

#### Full Bill Payment
- Lock entire bill
- Calculate total remaining
- Create payment with full amount
- Allocate proportionally to all unpaid items

#### Split Equally
- User specifies number of people
- Calculate per-person amount
- Handle rounding (last person gets remainder)
- Validate remaining balance
- Allocate proportionally

#### Selected Items Payment
- User selects items + quantities
- Validate availability (not already paid)
- Lock selected items
- Calculate total
- Create specific allocations

#### Remaining Balance Payment
- Calculate current remaining
- Lock bill
- Pay exact remaining amount
- Close bill if fully paid

#### Custom Amount Payment

- Minimum amount validation
- Maximum = remaining balance
- Proportional allocation strategy
- Clear allocation rules

### 5. Idempotency Strategy
- Client-provided idempotency key (UUID)
- Scope: per customer session
- TTL: 24 hours
- Store: Redis + PostgreSQL
- Return cached response for duplicates
- Unique constraint: (idempotency_key, customer_session_id)

### 6. Provider Abstraction
```typescript
interface PaymentProvider {
  initiatePayment(request: PaymentRequest): Promise<PaymentResponse>
  confirmPayment(paymentId: string): Promise<PaymentStatus>
  cancelPayment(paymentId: string): Promise<void>
  verifyWebhook(signature: string, payload: string): boolean
}
```

Implementations:
- MockPaymentProvider (for testing)
- StripeProvider
- IyzicoProvider
- PayTRProvider

### 7. Webhook Handling
- Signature verification
- Idempotent processing
- Raw payload storage
- Async processing (queue)
- Retry mechanism
- Dead letter queue
- Out-of-order event handling
- State reconciliation

### 8. Transaction Management
Critical operations in single transaction:
- Bill status update
- Payment record creation
- Allocation records creation
- Attempt record creation
- Balance recalculation

Use outbox pattern for:
- Notification sending
- Analytics events
- External system sync

### 9. Failure Scenarios

| Scenario | Handling |
|----------|----------|
| Provider timeout | Mark as PENDING, schedule retry |
| Bank decline | Mark as FAILED, release lock |
| 3D Secure required | Return REQUIRES_ACTION with redirect |
| Duplicate webhook | Check idempotency, skip processing |
| Webhook never arrives | Scheduled reconciliation job |
| DB commit fails | Rollback, log error, alert |
| Network partition | Retry with exponential backoff |
| Concurrent payments | Lock conflict, return 409 |
| User abandons | Expire after timeout |
| Success but response lost | Idempotency key returns cached result |

## API Design

### Public Endpoints


```
POST   /api/v1/public/qr/validate
  Body: { token: string }
  Response: { sessionId, billId, tableNumber }

GET    /api/v1/public/bills/:billId
  Headers: X-Session-Token
  Response: { bill, items, total, remaining }

POST   /api/v1/public/payments/quote
  Body: { billId, type, items?, amount?, splitCount? }
  Response: { amount, breakdown, allocations }

POST   /api/v1/public/payments/initiate
  Headers: X-Idempotency-Key, X-Session-Token
  Body: { billId, type, amount, items?, cardToken }
  Response: { paymentId, status, redirectUrl? }

GET    /api/v1/public/payments/:paymentId/status
  Response: { status, amount, createdAt, updatedAt }

POST   /api/v1/webhooks/payment-provider
  Headers: X-Provider-Signature
  Body: provider-specific payload
  Response: 200 OK
```

### Admin Endpoints
```
GET    /api/v1/admin/bills/:billId
GET    /api/v1/admin/bills/:billId/payments
GET    /api/v1/admin/payments?status=PENDING&from=&to=
GET    /api/v1/admin/payments/:paymentId
GET    /api/v1/admin/webhooks?paymentId=
POST   /api/v1/admin/bills/:billId/unlock
POST   /api/v1/admin/payments/:paymentId/reconcile
GET    /api/v1/admin/audit-logs?entity=&action=&from=&to=
GET    /api/v1/admin/health
GET    /api/v1/admin/metrics
```

## Database Schema (Prisma)

### Key Design Decisions
- Use Decimal type for all monetary values
- Version field for optimistic locking
- Composite indexes for query optimization
- Unique constraints for data integrity
- Soft delete with deletedAt
- Audit fields: createdAt, updatedAt, createdBy, updatedBy

### Indexes Strategy
- Bill: (status, tableId), (status, createdAt)
- Payment: (billId, status), (idempotencyKey), (status, createdAt)
- PaymentAllocation: (paymentId), (billItemId)
- WebhookEvent: (paymentId, processed), (createdAt)
- IdempotencyRecord: (key, scope) UNIQUE

## Security Measures

### Input Validation
- DTO validation with class-validator
- Zod schemas for complex validation
- Sanitization of user inputs
- SQL injection prevention (ORM)
- XSS prevention

### Rate Limiting
- Per IP: 100 req/15min
- Per session: 50 req/15min
- Payment initiation: 5 req/15min per session
- Webhook: 1000 req/min (provider specific)

### Authentication & Authorization
- QR token → Customer session
- Admin endpoints: JWT with role check
- Webhook: Signature verification
- Internal endpoints: API key

### Data Protection
- No raw card data storage
- PCI DSS compliance
- Sensitive data masking in logs
- Encrypted secrets (env vars)
- HTTPS only
- CORS configuration
- Helmet middleware

## Logging & Observability

### Structured Logging


```json
{
  "timestamp": "2024-01-01T12:00:00Z",
  "level": "info",
  "service": "payment-api",
  "traceId": "uuid",
  "userId": "masked",
  "action": "payment.initiated",
  "billId": "uuid",
  "paymentId": "uuid",
  "amount": "100.00",
  "currency": "TRY",
  "duration": 150
}
```

### Events to Log
- qr.validated
- session.created
- bill.viewed
- payment.quote.requested
- payment.initiated
- payment.attempt.started
- payment.provider.request
- payment.provider.response
- payment.status.changed
- payment.allocation.created
- webhook.received
- webhook.processed
- conflict.detected
- validation.failed
- admin.action
- reconciliation.started
- reconciliation.completed

### Metrics
- payment_initiated_total
- payment_success_total
- payment_failed_total
- payment_duration_seconds
- webhook_processing_duration_seconds
- concurrent_payment_conflicts_total
- overpayment_prevented_total
- bill_remaining_balance_gauge

### Health Checks
- Database connectivity
- Redis connectivity
- Provider API reachability
- Queue health
- Disk space
- Memory usage

## Folder Structure


```
qr-payment-backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/
│   │   ├── config.module.ts
│   │   ├── config.service.ts
│   │   └── validation.schema.ts
│   ├── common/
│   │   ├── decorators/
│   │   ├── filters/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   ├── utils/
│   │   │   ├── monetary.util.ts
│   │   │   ├── crypto.util.ts
│   │   │   └── date.util.ts
│   │   ├── constants/
│   │   └── types/
│   ├── database/
│   │   ├── database.module.ts
│   │   └── prisma.service.ts
│   ├── redis/
│   │   ├── redis.module.ts
│   │   └── redis.service.ts
│   ├── logger/
│   │   ├── logger.module.ts
│   │   └── logger.service.ts
│   ├── queue/
│   │   ├── queue.module.ts
│   │   └── processors/
│   ├── modules/
│   │   ├── qr/
│   │   │   ├── qr.module.ts
│   │   │   ├── qr.controller.ts
│   │   │   ├── qr.service.ts
│   │   │   ├── dto/
│   │   │   └── entities/
│   │   ├── session/
│   │   │   ├── session.module.ts
│   │   │   ├── session.service.ts
│   │   │   ├── session.guard.ts
│   │   │   └── entities/
│   │   ├── bill/
│   │   │   ├── bill.module.ts
│   │   │   ├── bill.controller.ts
│   │   │   ├── bill.service.ts
│   │   │   ├── bill.repository.ts
│   │   │   ├── dto/
│   │   │   ├── entities/
│   │   │   └── domain/
│   │   ├── payment/
│   │   │   ├── payment.module.ts
│   │   │   ├── controllers/
│   │   │   │   ├── payment.controller.ts
│   │   │   │   └── payment-quote.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── payment.service.ts
│   │   │   │   ├── payment-orchestrator.service.ts
│   │   │   │   ├── payment-validator.service.ts
│   │   │   │   ├── payment-allocation.service.ts
│   │   │   │   └── idempotency.service.ts
│   │   │   ├── repositories/
│   │   │   │   ├── payment.repository.ts
│   │   │   │   └── payment-allocation.repository.ts
│   │   │   ├── domain/
│   │   │   │   ├── payment.entity.ts
│   │   │   │   ├── payment-state-machine.ts
│   │   │   │   └── payment-types/
│   │   │   ├── dto/
│   │   │   └── strategies/
│   │   │       ├── full-payment.strategy.ts
│   │   │       ├── split-equally.strategy.ts
│   │   │       ├── selected-items.strategy.ts
│   │   │       ├── remaining-balance.strategy.ts
│   │   │       └── custom-amount.strategy.ts
│   │   ├── provider/
│   │   │   ├── provider.module.ts
│   │   │   ├── interfaces/
│   │   │   │   └── payment-provider.interface.ts
│   │   │   ├── implementations/
│   │   │   │   ├── mock-provider.service.ts
│   │   │   │   ├── stripe-provider.service.ts
│   │   │   │   └── iyzico-provider.service.ts
│   │   │   └── dto/
│   │   ├── webhook/
│   │   │   ├── webhook.module.ts
│   │   │   ├── webhook.controller.ts
│   │   │   ├── webhook.service.ts
│   │   │   ├── webhook.processor.ts
│   │   │   └── dto/
│   │   ├── admin/
│   │   │   ├── admin.module.ts
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   └── guards/
│   │   ├── audit/
│   │   │   ├── audit.module.ts
│   │   │   ├── audit.service.ts
│   │   │   └── entities/
│   │   └── health/
│   │       ├── health.module.ts
│   │       └── health.controller.ts
│   └── jobs/
│       ├── reconciliation.job.ts
│       └── payment-expiry.job.ts
├── test/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docker/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── docker-compose.dev.yml
├── .env.example
├── .gitignore
├── nest-cli.json
├── package.json
├── tsconfig.json
└── README.md
```

## Development Phases

### Phase 1: Foundation
- Project setup
- Database schema
- Config management
- Logging infrastructure
- Error handling
- Docker setup

### Phase 2: QR & Session
- QR token generation & validation
- Customer session management
- Bill viewing
- Security guards

### Phase 3: Payment Core
- Payment domain model
- Idempotency
- Full payment
- Remaining balance payment
- Provider abstraction
- Mock provider

### Phase 4: Advanced Payment Types
- Selected items payment
- Split equally
- Custom amount
- Allocation logic
- Concurrency control
- Overpayment prevention

### Phase 5: Provider Integration
- Payment attempt management
- State transitions
- 3D Secure handling
- Retry logic

### Phase 6: Webhooks & Reconciliation
- Webhook verification
- Event persistence
- Async processing
- Reconciliation job
- Recovery mechanisms

### Phase 7: Admin & Operations
- Admin endpoints
- Audit logging
- Monitoring
- Health checks
- Security hardening

### Phase 8: Testing & Documentation
- Unit tests
- Integration tests
- E2E tests
- API documentation
- Deployment guide

## Kiro Features Usage

### Specs Mode
Bu proje için Specs mode kullanımı:
1. Her phase için ayrı spec dosyası oluştur
2. Spec içinde requirements, design, implementation tasks tanımla
3. Her task için acceptance criteria belirle
4. Incremental development ile ilerle
5. Her phase tamamlandığında review yap

Örnek spec yapısı:
```markdown
# Phase 1: Foundation

## Requirements
- TypeScript strict mode
- NestJS framework setup
- PostgreSQL + Prisma
- Redis connection
- Docker containerization

## Design
- Clean architecture
- Modular structure
- Config management pattern
- Logging strategy

## Implementation Tasks
- [ ] Initialize NestJS project
- [ ] Setup Prisma schema
- [ ] Create config module
- [ ] Implement logger service
- [ ] Setup Docker compose

## Acceptance Criteria
- App starts successfully
- Database migrations run
- Redis connection established
- Structured logs output
- Docker containers healthy
```

### Agent Hooks
Kullanılabilecek hooks:
1. **On Save Hook**: Test çalıştırma
   - Trigger: File save
   - Action: Run related unit tests
   
2. **Pre-commit Hook**: Linting & formatting
   - Trigger: Git commit
   - Action: Run ESLint + Prettier

3. **Migration Hook**: Schema değişikliği
   - Trigger: schema.prisma save
   - Action: Generate Prisma client

4. **Build Hook**: Type checking
   - Trigger: Manual
   - Action: Run TypeScript compiler

### Sub-agents
Kullanılabilecek sub-agents:
1. **context-gatherer**: Codebase exploration
   - Payment flow analizi
   - Concurrency control mekanizmaları
   - Error handling patterns

2. **general-task-execution**: Paralel görevler
   - Test yazımı
   - DTO oluşturma
   - Documentation güncelleme

## Next Steps

1. Mevcut basit backend'i sil veya yedekle
2. Phase 1'den başlayarak production backend'i oluştur
3. Her phase'i tamamla ve test et
4. Production checklist'i kontrol et
5. Deploy et

---

**Bu doküman production-grade backend geliştirme için master plan'dır.**
**Her karar bilinçli, her kod güvenli, her senaryo düşünülmüş olmalıdır.**
