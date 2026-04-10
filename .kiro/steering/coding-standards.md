---
inclusion: always
---

# Coding Standards - QR Payment Backend

## TypeScript Rules

- **Strict mode**: Always enabled
- **No any**: Use unknown or proper types
- **No magic numbers**: Use constants or enums
- **Explicit return types**: All functions must have return type
- **No unused variables**: Clean code only

## Naming Conventions

- **Files**: kebab-case (payment-service.ts)
- **Classes**: PascalCase (PaymentService)
- **Interfaces**: PascalCase with I prefix (IPaymentProvider)
- **Functions**: camelCase (calculateTotal)
- **Constants**: UPPER_SNAKE_CASE (MAX_PAYMENT_AMOUNT)
- **Enums**: PascalCase (PaymentStatus)

## Financial Code Rules

### CRITICAL: Monetary Values
```typescript
// ❌ NEVER DO THIS
const amount = 100.50; // Float arithmetic is dangerous

// ✅ ALWAYS DO THIS
import { Decimal } from 'decimal.js';
const amount = new Decimal('100.50');

// OR use smallest currency unit
const amountInCents = 10050; // 100.50 TRY = 10050 kuruş
```

### Transaction Boundaries
```typescript
// ✅ Critical operations in single transaction
await prisma.$transaction(async (tx) => {
  await tx.payment.create({...});
  await tx.bill.update({...});
  await tx.paymentAllocation.createMany({...});
});
```

### Concurrency Control
```typescript
// ✅ Always use locking for financial operations
const lock = await this.redisService.acquireLock(`bill:${billId}`, 30000);
try {
  // Critical section
} finally {
  await lock.release();
}
```

## Error Handling

### Custom Exceptions
```typescript
// ✅ Use domain-specific exceptions
throw new InsufficientBalanceException(billId, requestedAmount, availableAmount);

// ❌ Don't use generic errors
throw new Error('Not enough balance');
```

### Logging
```typescript
// ✅ Structured logging with context
this.logger.error('Payment failed', {
  paymentId,
  billId,
  amount: amount.toString(),
  error: error.message,
  stack: error.stack
});

// ❌ Don't log sensitive data
this.logger.info('Card: ' + cardNumber); // NEVER!
```

## Security Rules

### Input Validation
- Validate ALL user inputs
- Use DTO classes with class-validator
- Sanitize before processing
- Never trust client data

### Sensitive Data
- NEVER log card numbers, CVV, passwords
- Mask sensitive data in logs
- Use environment variables for secrets
- No hardcoded credentials

### SQL Injection Prevention
- Always use Prisma ORM
- Never concatenate SQL strings
- Use parameterized queries

## Code Organization

### Service Layer
- Single Responsibility Principle
- Dependency Injection
- Interface-based design
- Testable code

### Repository Pattern
```typescript
// ✅ Repository handles data access
class PaymentRepository {
  async findById(id: string): Promise<Payment | null> {
    return this.prisma.payment.findUnique({ where: { id } });
  }
}

// ✅ Service handles business logic
class PaymentService {
  constructor(private readonly paymentRepo: PaymentRepository) {}
  
  async processPayment(request: PaymentRequest): Promise<Payment> {
    // Business logic here
  }
}
```

## Testing Requirements

- Unit test coverage: > 80%
- Integration tests for critical flows
- E2E tests for payment scenarios
- Mock external dependencies
- Test edge cases and failures

## Documentation

- JSDoc for public APIs
- README for each module
- Inline comments for complex logic
- API documentation with Swagger

## Git Commit Messages

Format: `type(scope): message`

Types:
- feat: New feature
- fix: Bug fix
- refactor: Code refactoring
- test: Adding tests
- docs: Documentation
- chore: Maintenance

Example: `feat(payment): add split equally payment type`

## Code Review Checklist

- [ ] No hardcoded values
- [ ] Proper error handling
- [ ] Transaction boundaries correct
- [ ] Concurrency control in place
- [ ] Tests written
- [ ] No sensitive data in logs
- [ ] TypeScript strict compliance
- [ ] Documentation updated
