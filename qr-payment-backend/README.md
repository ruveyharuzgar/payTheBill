# QR Payment Backend - Production Grade

Enterprise-level QR-based restaurant payment system backend built with NestJS, TypeScript, PostgreSQL, and Redis.

## 🎯 Project Status

**Phase 1: Foundation** ✅ COMPLETED
- TypeScript strict mode setup
- NestJS framework configuration
- PostgreSQL + Prisma ORM
- Redis with distributed locking
- Structured JSON logging
- Error handling framework
- Health check endpoints
- Docker containerization
- Seed data for development

**Next Phases:**
- Phase 2: QR & Session Management
- Phase 3: Payment Core
- Phase 4: Advanced Payment Types
- Phase 5: Provider Integration
- Phase 6: Webhooks & Reconciliation
- Phase 7: Admin & Operations
- Phase 8: Testing & Documentation

## 🏗️ Architecture

### Tech Stack
- **Runtime**: Node.js 20.x LTS
- **Language**: TypeScript 5.x (strict mode)
- **Framework**: NestJS 10.x
- **Database**: MySQL 8.0
- **ORM**: Prisma 5.x
- **Cache**: Redis 7.x
- **Validation**: class-validator
- **Documentation**: Swagger/OpenAPI
- **Containerization**: Docker

### Design Principles
- Clean Architecture
- Domain-Driven Design
- SOLID Principles
- Repository Pattern
- Dependency Injection
- Test-Driven Development

### Key Features
- ✅ Decimal-based monetary calculations (NO FLOAT)
- ✅ Distributed locking for concurrency control
- ✅ Optimistic locking with version fields
- ✅ Idempotency support
- ✅ Structured JSON logging with sensitive data masking
- ✅ Comprehensive error handling
- ✅ Health check endpoints
- ✅ Rate limiting
- ✅ Security best practices (Helmet, CORS, validation)

## 🚀 Quick Start

### Prerequisites
- Node.js 20.x or higher
- Docker & Docker Compose
- MySQL 8.0 (or use Docker)
- Redis 7.x (or use Docker)
- TablePlus (optional, for database management)

### Installation

1. **Clone and navigate:**
```bash
cd qr-payment-backend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Start infrastructure (Docker):**
```bash
npm run docker:dev
```

This starts MySQL and Redis containers.

4. **Setup database:**
```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed sample data
npm run prisma:seed
```

5. **Start development server:**
```bash
npm run start:dev
```

The API will be available at `http://localhost:3000/api/v1`

### API Documentation

Swagger documentation is available at:
```
http://localhost:3000/api/docs
```

## 📁 Project Structure

```
qr-payment-backend/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── migrations/            # Migration history
│   └── seed.ts                # Seed data
├── src/
│   ├── main.ts                # Application entry point
│   ├── app.module.ts          # Root module
│   ├── config/                # Configuration management
│   │   ├── config.module.ts
│   │   ├── config.service.ts
│   │   └── validation.schema.ts
│   ├── common/                # Shared utilities
│   │   ├── constants/
│   │   ├── exceptions/
│   │   ├── filters/
│   │   └── utils/
│   ├── database/              # Prisma service
│   ├── redis/                 # Redis service
│   ├── logger/                # Logger service
│   └── health/                # Health check
├── docker/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── docker-compose.dev.yml
├── .env                       # Environment variables
├── .env.example               # Environment template
└── README.md
```

## 🔧 Configuration

All configuration is managed through environment variables. See `.env.example` for all available options.

### Critical Environment Variables

```bash
# Database (MySQL)
DATABASE_URL=mysql://root:password@localhost:3306/qr_payment

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Security (CHANGE IN PRODUCTION!)
JWT_SECRET=your-super-secret-jwt-key
QR_TOKEN_SECRET=your-qr-token-secret
SESSION_SECRET=your-session-secret
```

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 📊 Health Checks

### Endpoints

- `GET /api/v1/health` - Overall health status
- `GET /api/v1/health/ready` - Readiness probe
- `GET /api/v1/health/live` - Liveness probe

### Example Response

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

## 🔒 Security

### Implemented Security Measures

- ✅ Helmet middleware for HTTP headers
- ✅ CORS configuration
- ✅ Rate limiting (global + payment-specific)
- ✅ Input validation with class-validator
- ✅ SQL injection prevention (Prisma ORM)
- ✅ Sensitive data masking in logs
- ✅ Environment-based secrets
- ✅ TypeScript strict mode

### Security Checklist

See `.kiro/steering/security-checklist.md` for complete security requirements.

## 💰 Financial Transaction Safety

### Monetary Calculations

All monetary values use `Decimal.js` to avoid floating-point precision errors:

```typescript
import { Decimal } from 'decimal.js';

// ✅ Correct
const amount = new Decimal('100.50');
const total = amount.plus(new Decimal('25.30'));

// ❌ Wrong
const amount = 100.50 + 25.30; // Floating-point error!
```

### Concurrency Control

Distributed locking prevents race conditions:

```typescript
const lock = await this.redisService.acquireLock(`bill:${billId}`, 30000);
try {
  // Critical section - payment processing
} finally {
  await lock.release();
}
```

### Transaction Management

Critical operations are atomic:

```typescript
await prisma.$transaction(async (tx) => {
  await tx.payment.create({...});
  await tx.bill.update({...});
  await tx.paymentAllocation.createMany({...});
});
```

## 📝 Logging

Structured JSON logging with automatic sensitive data masking:

```typescript
this.logger.log('Payment initiated', {
  paymentId,
  billId,
  amount: amount.toString(),
  cardLast4: '4242', // Masked automatically
});
```

### Log Levels

- `error`: Errors and exceptions
- `warn`: Warnings and potential issues
- `info`: General information
- `debug`: Detailed debugging information

## 🐳 Docker

### Development

```bash
# Start infrastructure only
npm run docker:dev

# Stop
npm run docker:down
```

### Production

```bash
# Build and start all services
docker-compose -f docker/docker-compose.yml up --build

# Stop
docker-compose -f docker/docker-compose.yml down
```

## 📚 Database

### Migrations

```bash
# Create new migration
npx prisma migrate dev --name migration_name

# Apply migrations (production)
npx prisma migrate deploy

# Reset database (development only!)
npx prisma migrate reset
```

### Prisma Studio

Visual database browser:

```bash
npm run prisma:studio
```

Access at `http://localhost:5555`

## 🎯 Sample Data

After running `npm run prisma:seed`, you'll have:

- **Table 1**: Bill with 4 items (490.50 TRY)
  - 2x Izgara Köfte
  - 1x Çoban Salata
  - 3x Ayran
  - 2x Baklava

- **Table 2**: Bill with 4 items (926.50 TRY)
  - 3x Karışık Izgara
  - 2x Mevsim Salata
  - 4x Coca Cola
  - 2x Künefe

- **Table 3**: Partially paid bill (218.00 TRY)
  - 4x Lahmacun (2 paid, 2 remaining)

## 🔄 Development Workflow

1. Make changes to code
2. Application auto-reloads (watch mode)
3. Run tests: `npm test`
4. Check types: `npm run build`
5. Lint: `npm run lint`
6. Format: `npm run format`

## 📖 API Endpoints (Phase 1)

### Health Check

- `GET /api/v1/health` - Health status
- `GET /api/v1/health/ready` - Readiness check
- `GET /api/v1/health/live` - Liveness check

### Coming in Next Phases

- QR token validation
- Bill viewing
- Payment processing
- Webhook handling
- Admin operations

## 🚧 Roadmap

### Phase 2: QR & Session (Next)
- QR token generation & validation
- Customer session management
- Bill viewing endpoints
- Session guards

### Phase 3: Payment Core
- Payment domain model
- Idempotency
- Full payment
- Remaining balance payment

### Phase 4: Advanced Payment Types
- Selected items payment
- Split equally
- Custom amount
- Allocation logic
- Overpayment prevention

### Phase 5: Provider Integration
- Payment provider abstraction
- Mock provider
- Real provider adapters (Stripe, iyzico)
- 3D Secure handling

### Phase 6: Webhooks & Reconciliation
- Webhook verification
- Event persistence
- Reconciliation job
- Recovery mechanisms

### Phase 7: Admin & Operations
- Admin endpoints
- Audit logging
- Monitoring
- Security hardening

### Phase 8: Testing & Documentation
- Comprehensive test suite
- API documentation
- Deployment guide
- Operations manual

## 🤝 Contributing

This is a production-grade project. All code must:

- Pass TypeScript strict mode
- Have > 80% test coverage
- Follow coding standards (see `.kiro/steering/coding-standards.md`)
- Follow financial rules (see `.kiro/steering/financial-rules.md`)
- Pass security checklist (see `.kiro/steering/security-checklist.md`)

## 📄 License

Proprietary - All rights reserved

## 🆘 Support

For issues or questions, please check:
1. This README
2. Swagger documentation (`/api/docs`)
3. Steering files in `.kiro/steering/`
4. Phase specifications in `.kiro/specs/`

---

**Built with ❤️ using NestJS, TypeScript, and best practices for financial systems**
