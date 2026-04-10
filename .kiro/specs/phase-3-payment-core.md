# Phase 3: Payment Core

## Overview
Bu phase'de ödeme başlatma, idempotency, full payment ve remaining balance payment implementasyonu yapılacak. Mock payment provider ile test edilebilir bir ödeme sistemi kurulacak.

## Requirements

### Functional Requirements
- Payment initiation with idempotency
- Full bill payment type
- Remaining balance payment type
- Payment provider abstraction
- Mock payment provider implementation
- Payment state machine
- Payment attempt tracking
- Overpayment prevention
- Concurrency control with locking

### Non-Functional Requirements
- All monetary calculations with Decimal.js
- Transaction boundaries for critical operations
- Distributed locking for concurrent payments
- Idempotency key support (24 hour TTL)
- Audit logging for all payment events
- Performance: <2s for payment processing

## Architecture Design

### Modules
```
src/modules/
├── payment/
│   ├── payment.module.ts
│   ├── controllers/
│   │   ├── payment.controller.ts
│   │   └── payment-quote.controller.ts
│   ├── services/
│   │   ├── payment.service.ts
│   │   ├── payment-orchestrator.service.ts
│   │   ├── payment-validator.service.ts
│   │   └── idempotency.service.ts
│   ├── repositories/
│   │   ├── payment.repository.ts
│   │   └── payment-allocation.repository.ts
│   ├── domain/
│   │   ├── payment-state-machine.ts
│   │   └── payment-types/
│   │       ├── full-payment.strategy.ts
│   │       └── remaining-balance.strategy.ts
│   ├── dto/
│   │   ├── initiate-payment.dto.ts
│   │   ├── payment-quote.dto.ts
│   │   └── payment-response.dto.ts
│   └── interfaces/
│       └── payment-strategy.interface.ts
└── provider/
    ├── provider.module.ts
    ├── interfaces/
    │   └── payment-provider.interface.ts
    ├── implementations/
    │   └── mock-provider.service.ts
    └── dto/
        ├── provider-request.dto.ts
        └── provider-response.dto.ts
```

### Payment Flow

#### Full Payment Flow
```
1. Client requests payment quote
2. Backend calculates total remaining
3. Client initiates payment with idempotency key
4. Backend acquires distributed lock on bill
5. Backend validates amount and balance
6. Backend creates payment record (CREATED)
7. Backend creates payment attempt
8. Backend calls payment provider
9. Provider processes (mock: instant success/fail)
10. Backend updates payment status
11. Backend creates allocations
12. Backend updates bill status
13. Backend releases lock
14. Backend returns result
```

#### Idempotency Flow
```
1. Client sends request with idempotency key
2. Backend checks if key exists
3. If exists: return cached response
4. If not: process payment and cache response
5. TTL: 24 hours
```

## Implementation Tasks

### Task 1: Payment Provider Abstraction ✅
- [ ] Define IPaymentProvider interface
- [ ] Provider request/response DTOs
- [ ] Mock provider implementation
- [ ] Provider factory/registry

### Task 2: Payment Domain ✅
- [ ] Payment state machine
- [ ] Payment type enum
- [ ] Payment status enum
- [ ] State transition validation

### Task 3: Payment Strategy Pattern ✅
- [ ] IPaymentStrategy interface
- [ ] FullPaymentStrategy
- [ ] RemainingBalanceStrategy
- [ ] Strategy factory

### Task 4: Idempotency Service ✅
- [ ] Store idempotency records
- [ ] Check for duplicates
- [ ] Cache responses in Redis
- [ ] TTL management

### Task 5: Payment Validator ✅
- [ ] Validate payment amount
- [ ] Check remaining balance
- [ ] Prevent overpayment
- [ ] Validate session-bill association

### Task 6: Payment Orchestrator ✅
- [ ] Coordinate payment flow
- [ ] Acquire distributed lock
- [ ] Call provider
- [ ] Handle success/failure
- [ ] Create allocations
- [ ] Update bill status
- [ ] Release lock

### Task 7: Payment Repository ✅
- [ ] Create payment
- [ ] Update payment status
- [ ] Create payment attempt
- [ ] Find by idempotency key

### Task 8: Allocation Repository ✅
- [ ] Create allocations
- [ ] Update bill item paid quantities
- [ ] Calculate proportional distribution

### Task 9: API Endpoints ✅
- [ ] POST /api/v1/public/payments/quote
- [ ] POST /api/v1/public/payments/initiate
- [ ] GET /api/v1/public/payments/:id/status
- [ ] Swagger documentation

### Task 10: Testing ✅
- [ ] Unit tests for strategies
- [ ] Unit tests for state machine
- [ ] Unit tests for validator
- [ ] Integration tests for payment flow
- [ ] Concurrency tests
- [ ] Idempotency tests

## API Specification

### POST /api/v1/public/payments/quote

**Headers:**
```
X-Session-Token: session-token
```

**Request:**
```json
{
  "billId": "uuid",
  "type": "FULL"
}
```

**Response (200):**
```json
{
  "amount": "490.50",
  "currency": "TRY",
  "breakdown": {
    "subtotal": "450.00",
    "tax": "40.50",
    "serviceCharge": "0.00"
  },
  "items": [
    {
      "itemId": "uuid",
      "name": "Izgara Köfte",
      "quantity": 2,
      "amount": "261.60"
    }
  ]
}
```

### POST /api/v1/public/payments/initiate

**Headers:**
```
X-Session-Token: session-token
X-Idempotency-Key: uuid-v4
```

**Request:**
```json
{
  "billId": "uuid",
  "type": "FULL",
  "amount": "490.50",
  "cardToken": "mock-card-token-4242"
}
```

**Response (200):**
```json
{
  "paymentId": "uuid",
  "status": "SUCCESS",
  "amount": "490.50",
  "currency": "TRY",
  "message": "Payment successful",
  "transactionId": "provider-txn-123",
  "createdAt": "2024-01-01T12:00:00Z"
}
```

**Response (202) - Requires Action:**
```json
{
  "paymentId": "uuid",
  "status": "REQUIRES_ACTION",
  "redirectUrl": "https://3dsecure.example.com/...",
  "message": "3D Secure authentication required"
}
```

**Errors:**
- 400: Invalid amount
- 400: Overpayment attempt
- 401: Invalid session
- 409: Concurrent payment conflict
- 402: Payment declined
- 429: Rate limit exceeded

### GET /api/v1/public/payments/:paymentId/status

**Headers:**
```
X-Session-Token: session-token
```

**Response (200):**
```json
{
  "paymentId": "uuid",
  "status": "SUCCESS",
  "amount": "490.50",
  "currency": "TRY",
  "createdAt": "2024-01-01T12:00:00Z",
  "completedAt": "2024-01-01T12:00:05Z"
}
```

## Payment State Machine

### States
- CREATED - Payment record created
- INITIATED - Sent to provider
- REQUIRES_ACTION - 3D Secure needed
- PENDING - Waiting for confirmation
- SUCCESS - Payment successful
- FAILED - Payment failed
- CANCELED - Payment canceled
- EXPIRED - Payment expired

### Valid Transitions
```
CREATED → INITIATED
INITIATED → REQUIRES_ACTION
INITIATED → PENDING
INITIATED → SUCCESS
INITIATED → FAILED
REQUIRES_ACTION → PENDING
REQUIRES_ACTION → FAILED
PENDING → SUCCESS
PENDING → FAILED
* → CANCELED (admin only)
* → EXPIRED (timeout)
```

### Invalid Transitions
- SUCCESS → any (immutable)
- FAILED → SUCCESS (create new payment)
- CANCELED → any (final state)

## Mock Payment Provider

### Test Cards
```typescript
const TEST_CARDS = {
  SUCCESS: 'mock-card-token-4242',
  DECLINE: 'mock-card-token-0000',
  INSUFFICIENT_FUNDS: 'mock-card-token-0001',
  REQUIRES_3DS: 'mock-card-token-3ds',
  TIMEOUT: 'mock-card-token-timeout',
};
```

### Behavior
- SUCCESS: Instant success
- DECLINE: Instant decline
- INSUFFICIENT_FUNDS: Decline with specific error
- REQUIRES_3DS: Return REQUIRES_ACTION
- TIMEOUT: Simulate 5s delay then success

## Concurrency Control

### Distributed Locking
```typescript
const lock = await this.redis.acquireLock(`bill:${billId}`, 30000);
try {
  // Critical section
  // 1. Revalidate balance
  // 2. Process payment
  // 3. Update bill
} finally {
  await lock.release();
}
```

### Optimistic Locking
```typescript
// Bill has version field
await prisma.bill.update({
  where: {
    id: billId,
    version: currentVersion, // Optimistic lock
  },
  data: {
    status: 'PAID',
    version: { increment: 1 },
  },
});
```

## Overpayment Prevention

### Pre-Payment Validation
```typescript
const remainingBalance = await calculateRemainingBalance(billId);
if (requestedAmount.greaterThan(remainingBalance)) {
  throw new OverpaymentAttemptException();
}
```

### Lock and Revalidate
```typescript
const lock = await acquireLock(billId);
try {
  // Revalidate after acquiring lock
  const currentBalance = await calculateRemainingBalance(billId);
  if (requestedAmount.greaterThan(currentBalance)) {
    throw new OverpaymentAttemptException();
  }
  // Process payment
} finally {
  await lock.release();
}
```

### Post-Payment Verification
```typescript
await prisma.$transaction(async (tx) => {
  // Create payment
  // Update bill
  
  // Verify total paid doesn't exceed grand total
  const totalPaid = await calculateTotalPaid(tx, billId);
  if (totalPaid.greaterThan(bill.grandTotal)) {
    throw new Error('Overpayment detected - rolling back');
  }
});
```

## Allocation Strategy

### Full Payment
```typescript
// Allocate proportionally to all unpaid items
const unpaidItems = items.filter(i => i.remainingQuantity > 0);
const weights = unpaidItems.map(i => i.total);
const allocations = MonetaryUtil.allocateProportionally(amount, weights);
```

### Remaining Balance
```typescript
// Same as full payment but for remaining balance only
const remainingBalance = calculateRemainingBalance();
// Allocate to unpaid items
```

## Testing Strategy

### Unit Tests

**Payment Strategies:**
- Full payment calculation
- Remaining balance calculation
- Allocation correctness

**State Machine:**
- Valid transitions
- Invalid transitions
- State validation

**Validator:**
- Amount validation
- Overpayment detection
- Balance checks

### Integration Tests

**Payment Flow:**
- Successful payment
- Declined payment
- Concurrent payments
- Idempotency

**Concurrency:**
- Two simultaneous payments
- Lock acquisition
- Lock timeout

### E2E Tests

**Complete Flow:**
1. QR validate
2. View bill
3. Get quote
4. Initiate payment
5. Check status
6. Verify bill updated

## Acceptance Criteria

### Functional
- [x] Payment quote works
- [x] Payment initiation works
- [x] Full payment type works
- [x] Remaining balance payment works
- [x] Mock provider works
- [x] Idempotency works
- [x] Overpayment prevented
- [x] Concurrent payments handled
- [x] Bill status updated correctly
- [x] Allocations created correctly

### Non-Functional
- [x] Decimal calculations
- [x] Transaction boundaries
- [x] Distributed locking
- [x] Response time <2s
- [x] Audit logging
- [x] TypeScript strict
- [x] >80% test coverage

### Security
- [x] Session validation
- [x] Amount validation
- [x] Rate limiting
- [x] Idempotency key validation
- [x] No sensitive data in logs

## Files to Create

1. Payment Provider (3 files)
2. Payment Domain (5 files)
3. Payment Services (4 files)
4. Payment Repositories (2 files)
5. Payment Controllers (2 files)
6. DTOs (6 files)
7. Tests (10+ files)

Total: ~30 files

## Risks & Mitigations

### Risk 1: Race Conditions
**Mitigation**: Distributed locking + optimistic locking

### Risk 2: Overpayment
**Mitigation**: Pre-validation + lock + revalidation + post-verification

### Risk 3: Idempotency Key Collision
**Mitigation**: UUID v4 + scope per session

### Risk 4: Provider Timeout
**Mitigation**: Timeout handling + retry logic + PENDING state

## Next Steps After Phase 3

Phase 4 will add:
- Selected items payment
- Split equally payment
- Custom amount payment
- Advanced allocation strategies

---

**Status**: Ready to implement
**Estimated Time**: 6-8 hours
**Dependencies**: Phase 1 (✅), Phase 2 (✅)
**Blocks**: Phase 4, 5, 6, 7, 8
