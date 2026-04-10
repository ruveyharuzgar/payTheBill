---
inclusion: always
---

# Financial Transaction Rules

## Core Principles

### 1. Money is Sacred
- Every cent matters
- No rounding errors
- Audit everything
- Idempotency is mandatory

### 2. Atomicity
- Financial operations are atomic
- All or nothing
- No partial states
- Rollback on failure

### 3. Consistency
- Balance always correct
- No negative balances
- No overpayment
- State machine enforced

### 4. Isolation
- Concurrent operations isolated
- Locking mechanisms in place
- Race conditions prevented
- Serializable transactions for critical ops

### 5. Durability
- All transactions persisted
- Audit trail complete
- Recovery possible
- No data loss

## Monetary Calculations

### Use Decimal Library
```typescript
import { Decimal } from 'decimal.js';

// ✅ Correct
const total = new Decimal('100.50')
  .plus(new Decimal('25.30'))
  .times(new Decimal('1.09')); // with tax

// ❌ Wrong
const total = 100.50 + 25.30 * 1.09; // Float precision issues
```

### Rounding Rules
- Always round to 2 decimal places for TRY
- Use ROUND_HALF_UP strategy
- Document rounding in split payments
- Last person gets remainder in split equally

### Currency Handling
- Store currency code with amount
- Never mix currencies
- Validate currency in requests
- Support multi-currency if needed

## Payment State Machine

### Valid Transitions
```
CREATED → INITIATED → PENDING → SUCCESS
CREATED → INITIATED → FAILED
INITIATED → REQUIRES_ACTION → PENDING → SUCCESS
INITIATED → REQUIRES_ACTION → FAILED
PENDING → SUCCESS
PENDING → FAILED
* → CANCELED (admin only)
* → EXPIRED (timeout)
```

### Invalid Transitions
- SUCCESS → FAILED (immutable)
- FAILED → SUCCESS (create new payment)
- CANCELED → any state (final state)

## Overpayment Prevention

### Pre-Payment Validation
```typescript
const remainingBalance = await this.calculateRemainingBalance(billId);
if (requestedAmount.greaterThan(remainingBalance)) {
  throw new OverpaymentAttemptException();
}
```

### Lock During Payment
```typescript
const lock = await this.acquireBillLock(billId);
try {
  // Revalidate after lock
  const currentBalance = await this.calculateRemainingBalance(billId);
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
  const payment = await tx.payment.create({...});
  const bill = await tx.bill.update({...});
  
  // Verify integrity
  const totalPaid = await this.calculateTotalPaid(tx, billId);
  if (totalPaid.greaterThan(bill.grandTotal)) {
    throw new Error('Overpayment detected - rolling back');
  }
});
```

## Idempotency

### Key Generation
- Client provides UUID v4
- Scope: per customer session
- TTL: 24 hours
- Unique constraint in DB

### Implementation
```typescript
const existing = await this.findByIdempotencyKey(key, sessionId);
if (existing) {
  return existing.response; // Return cached result
}

// Process new request
const result = await this.processPayment(request);

// Store for future requests
await this.storeIdempotencyRecord(key, sessionId, result);
```

## Allocation Strategy

### Full Payment
- Allocate proportionally to all unpaid items
- Maintain item-level tracking

### Selected Items
- Allocate exactly to selected items
- Validate availability before allocation
- Lock selected items during payment

### Split Equally
- Calculate per-person amount
- Allocate proportionally
- Last person pays remainder

### Custom Amount
- Allocate proportionally to unpaid items
- Or use FIFO item allocation
- Document strategy clearly

## Reconciliation

### Daily Reconciliation
- Compare internal records with provider
- Identify discrepancies
- Alert on mismatches
- Manual review process

### Orphan Payment Detection
- Find payments stuck in PENDING > 1 hour
- Query provider for status
- Update internal state
- Alert if unresolvable

### Balance Verification
```typescript
// Bill total should equal sum of allocations
const billTotal = bill.grandTotal;
const allocatedTotal = await this.sumAllocations(billId);
if (!billTotal.equals(allocatedTotal)) {
  await this.alertBalanceMismatch(billId);
}
```

## Audit Requirements

### Log Every Financial Event
- Payment created
- Payment initiated
- Provider request sent
- Provider response received
- Payment status changed
- Allocation created
- Bill status changed
- Webhook received
- Reconciliation run

### Audit Log Format
```typescript
{
  timestamp: ISO8601,
  actor: userId | 'system',
  action: 'payment.created',
  entityType: 'payment',
  entityId: paymentId,
  changes: {
    before: {...},
    after: {...}
  },
  metadata: {
    billId,
    amount,
    currency
  }
}
```

## Failure Handling

### Provider Timeout
- Mark as PENDING
- Schedule retry (exponential backoff)
- Max 3 retries
- After max retries, mark as FAILED
- Alert operations team

### Database Failure
- Rollback transaction
- Log error with full context
- Return 500 to client
- Alert immediately
- Client should retry with same idempotency key

### Webhook Not Received
- Scheduled job checks PENDING payments > 30 min
- Query provider API for status
- Update internal state
- If provider says SUCCESS but we have PENDING, reconcile

### Concurrent Payment Conflict
- Return 409 Conflict
- Clear error message to user
- Suggest retry after few seconds
- Release lock immediately

## Security in Financial Operations

### Rate Limiting
- Payment initiation: 5 per 15 min per session
- Prevent brute force
- Prevent abuse

### Amount Validation
- Minimum: 1.00 TRY
- Maximum: Bill remaining balance
- No negative amounts
- No zero amounts (except for testing)

### Session Validation
- Verify session token
- Check session expiry
- Validate session-bill association
- Prevent session hijacking

## Testing Financial Logic

### Test Cases Required
- Successful payment
- Overpayment attempt
- Concurrent payment conflict
- Idempotency key reuse
- Provider timeout
- Provider decline
- Webhook duplicate
- Webhook out of order
- Split equally with rounding
- Selected items with partial quantity
- Custom amount edge cases
- Balance calculation accuracy

### Property-Based Testing
- Total paid never exceeds bill total
- Remaining balance always >= 0
- Sum of allocations equals payment amount
- State transitions always valid
