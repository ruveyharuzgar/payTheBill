# Phase 1: Foundation & Infrastructure

## Overview
Bu phase'de production-grade backend'in temelini oluşturuyoruz. NestJS framework, TypeScript strict mode, Prisma ORM, Redis, Docker ve temel infrastructure katmanları kurulacak.

## Requirements

### Technical Stack
- Node.js 20.x LTS
- TypeScript 5.x (strict mode)
- NestJS 10.x
- PostgreSQL 16.x
- Redis 7.x
- Prisma 5.x
- Docker & Docker Compose

### Core Infrastructure
- Configuration management (environment-based)
- Structured logging (JSON format)
- Error handling framework
- Database connection & migrations
- Redis connection & locking
- Health check endpoints
- API documentation (Swagger)

### Security Foundation
- Helmet middleware
- CORS configuration
- Rate limiting infrastructure
- Input validation pipes
- Global exception filters

## Design Decisions

### 1. Project Structure
```
qr-payment-backend/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── migrations/            # Migration history
│   └── seed.ts                # Seed data for development
├── src/
│   ├── main.ts                # Application entry point
│   ├── app.module.ts          # Root module
│   ├── config/                # Configuration module
│   ├── common/                # Shared utilities
│   ├── database/              # Prisma service
│   ├── redis/                 # Redis service
│   └── logger/                # Logger service
├── test/
├── docker/
├── .env.example
├── package.json
├── tsconfig.json
└── nest-cli.json
```

### 2. Configuration Strategy
- Environment-based configuration
- Validation at startup
- Type-safe config service
- Secrets from environment variables
- Different configs per environment (dev, staging, prod)

### 3. Logging Strategy
- Structured JSON logging
- Log levels: error, warn, info, debug
- Request ID tracking
- Sensitive data masking
- Context-aware logging

### 4. Error Handling
- Custom exception hierarchy
- Domain-specific exceptions
- Global exception filter
- Proper HTTP status codes
- User-friendly error messages
- Detailed error logging

### 5. Database Design
- Prisma ORM for type safety
- Migration-based schema management
- Decimal type for monetary values
- Audit fields (createdAt, updatedAt)
- Soft delete support
- Optimistic locking (version field)

## Implementation Tasks

### Task 1: Project Initialization
- [ ] Initialize NestJS project
- [ ] Configure TypeScript strict mode
- [ ] Setup ESLint & Prettier
- [ ] Configure Git ignore
- [ ] Create folder structure

### Task 2: Configuration Module
- [ ] Create ConfigModule
- [ ] Define configuration schema with validation
- [ ] Environment variable loading
- [ ] Type-safe ConfigService
- [ ] Document all config variables

### Task 3: Logger Module
- [ ] Create LoggerModule
- [ ] Implement structured JSON logging
- [ ] Add request ID tracking
- [ ] Implement sensitive data masking
- [ ] Create logger decorators

### Task 4: Database Setup
- [ ] Install Prisma
- [ ] Create Prisma schema
- [ ] Define core entities
- [ ] Setup PrismaService
- [ ] Create DatabaseModule
- [ ] Write initial migration

### Task 5: Redis Setup
- [ ] Install Redis client
- [ ] Create RedisService
- [ ] Implement distributed locking
- [ ] Create RedisModule
- [ ] Add health check

### Task 6: Common Module
- [ ] Create custom exceptions
- [ ] Create global exception filter
- [ ] Create validation pipe
- [ ] Create utility functions (monetary, crypto, date)
- [ ] Create constants and enums

### Task 7: Security Middleware
- [ ] Configure Helmet
- [ ] Setup CORS
- [ ] Implement rate limiting
- [ ] Add request logging interceptor

### Task 8: Health & Monitoring
- [ ] Create health check endpoint
- [ ] Database health indicator
- [ ] Redis health indicator
- [ ] Memory health indicator

### Task 9: API Documentation
- [ ] Setup Swagger
- [ ] Configure API documentation
- [ ] Add example responses

### Task 10: Docker Setup
- [ ] Create Dockerfile
- [ ] Create docker-compose.yml
- [ ] Configure PostgreSQL service
- [ ] Configure Redis service
- [ ] Add development docker-compose

### Task 11: Seed Data
- [ ] Create seed script
- [ ] Add sample tables
- [ ] Add sample bills
- [ ] Add sample items

## Critical Risks

### Risk 1: Configuration Leaks
**Mitigation**: 
- Never commit .env files
- Use .env.example as template
- Validate all required env vars at startup
- Use secrets manager in production

### Risk 2: Database Connection Pool Exhaustion
**Mitigation**:
- Configure connection pool limits
- Set query timeout
- Monitor active connections
- Implement connection retry logic

### Risk 3: Redis Connection Failures
**Mitigation**:
- Implement retry logic
- Graceful degradation
- Health check monitoring
- Alert on connection loss

### Risk 4: Logging Performance Impact
**Mitigation**:
- Async logging
- Log level configuration
- Avoid excessive logging in hot paths
- Use sampling for high-volume logs

## Acceptance Criteria

### Functional
- [ ] Application starts successfully
- [ ] Database connection established
- [ ] Redis connection established
- [ ] Migrations run successfully
- [ ] Seed data loads correctly
- [ ] Health endpoint returns 200
- [ ] Swagger UI accessible at /api/docs
- [ ] Structured logs output to console
- [ ] Environment validation works
- [ ] Docker containers start and communicate

### Non-Functional
- [ ] TypeScript strict mode enabled
- [ ] No TypeScript errors
- [ ] ESLint passes
- [ ] All dependencies installed
- [ ] Docker build succeeds
- [ ] Application restarts on code change (dev mode)

### Security
- [ ] No secrets in code
- [ ] Helmet middleware active
- [ ] CORS configured
- [ ] Rate limiting works
- [ ] Input validation active

## Files to Create

1. `package.json` - Dependencies and scripts
2. `tsconfig.json` - TypeScript configuration
3. `nest-cli.json` - NestJS CLI configuration
4. `.env.example` - Environment variables template
5. `.eslintrc.js` - ESLint configuration
6. `.prettierrc` - Prettier configuration
7. `src/main.ts` - Application entry point
8. `src/app.module.ts` - Root module
9. `src/config/config.module.ts` - Configuration module
10. `src/config/config.service.ts` - Configuration service
11. `src/config/validation.schema.ts` - Config validation
12. `src/logger/logger.module.ts` - Logger module
13. `src/logger/logger.service.ts` - Logger service
14. `src/database/database.module.ts` - Database module
15. `src/database/prisma.service.ts` - Prisma service
16. `src/redis/redis.module.ts` - Redis module
17. `src/redis/redis.service.ts` - Redis service
18. `src/common/filters/http-exception.filter.ts` - Exception filter
19. `src/common/pipes/validation.pipe.ts` - Validation pipe
20. `src/common/interceptors/logging.interceptor.ts` - Logging interceptor
21. `src/common/utils/monetary.util.ts` - Monetary utilities
22. `src/common/utils/crypto.util.ts` - Crypto utilities
23. `src/common/constants/index.ts` - Constants
24. `src/common/exceptions/base.exception.ts` - Base exception
25. `src/health/health.controller.ts` - Health check
26. `prisma/schema.prisma` - Database schema
27. `prisma/seed.ts` - Seed script
28. `docker/Dockerfile` - Docker image
29. `docker/docker-compose.yml` - Docker compose
30. `docker/docker-compose.dev.yml` - Dev docker compose

## Testing Strategy

### Unit Tests
- ConfigService validation
- Logger masking functionality
- Monetary utility functions
- Crypto utility functions
- Exception filters

### Integration Tests
- Database connection
- Redis connection
- Health check endpoint
- Configuration loading

### E2E Tests
- Application startup
- Health endpoint
- Swagger documentation

## Next Phase Preview

Phase 2 will build on this foundation:
- QR token generation and validation
- Customer session management
- Bill viewing endpoints
- Session guards

---

**Status**: Ready to implement
**Estimated Time**: 4-6 hours
**Dependencies**: None
**Blocks**: Phase 2, 3, 4, 5, 6, 7, 8
