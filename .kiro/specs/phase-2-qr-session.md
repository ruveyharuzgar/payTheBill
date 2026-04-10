# Phase 2: QR Token & Session Management

## Overview
Bu phase'de QR kod oluşturma, doğrulama ve müşteri oturum yönetimi implementasyonu yapılacak. Kullanıcılar QR kod okutarak hesaba erişebilecek ve güvenli bir session oluşturulacak.

## Requirements

### Functional Requirements
- QR token generation for tables
- QR token validation with expiration
- Customer session creation
- Session token management
- Bill viewing with session authentication
- Session expiration handling
- Token replay prevention

### Non-Functional Requirements
- QR tokens must be cryptographically signed
- Sessions must expire after inactivity
- All endpoints must be rate-limited
- Audit logging for all operations
- Performance: <100ms response time

## Architecture Design

### Modules
```
src/modules/
├── qr/
│   ├── qr.module.ts
│   ├── qr.controller.ts
│   ├── qr.service.ts
│   ├── dto/
│   │   ├── validate-qr.dto.ts
│   │   └── qr-response.dto.ts
│   └── entities/
├── session/
│   ├── session.module.ts
│   ├── session.service.ts
│   ├── session.guard.ts
│   ├── session.decorator.ts
│   └── entities/
└── bill/
    ├── bill.module.ts
    ├── bill.controller.ts
    ├── bill.service.ts
    ├── bill.repository.ts
    ├── dto/
    │   ├── bill-response.dto.ts
    │   └── bill-item-response.dto.ts
    └── entities/
```

### Data Flow

#### QR Token Validation Flow
```
1. User scans QR code
2. Mobile app sends token to POST /qr/validate
3. Backend validates token (signature, expiration)
4. Backend creates customer session
5. Backend returns session token + bill info
6. Mobile app stores session token
```

#### Bill Viewing Flow
```
1. User requests bill details
2. Mobile app sends GET /bills/:id with session token
3. Backend validates session token
4. Backend checks session-bill association
5. Backend returns bill with items
```

## Implementation Tasks

### Task 1: QR Service ✅
- [ ] Generate signed QR tokens for tables
- [ ] Validate QR token signature
- [ ] Check token expiration
- [ ] Prevent token replay
- [ ] Audit log QR access

### Task 2: Session Service ✅
- [ ] Create customer session
- [ ] Generate session token
- [ ] Store session in database
- [ ] Cache session in Redis
- [ ] Handle session expiration
- [ ] Session cleanup job

### Task 3: Session Guard ✅
- [ ] Create NestJS guard
- [ ] Extract session token from header
- [ ] Validate session token
- [ ] Check session expiration
- [ ] Attach session to request

### Task 4: Bill Service ✅
- [ ] Get bill by ID
- [ ] Calculate remaining balance
- [ ] Get bill items with allocation status
- [ ] Validate session-bill association
- [ ] Return formatted response

### Task 5: Bill Repository ✅
- [ ] Find bill by ID with relations
- [ ] Find bill items
- [ ] Calculate paid quantities
- [ ] Efficient queries with joins

### Task 6: API Endpoints ✅
- [ ] POST /api/v1/public/qr/validate
- [ ] GET /api/v1/public/bills/:billId
- [ ] Swagger documentation
- [ ] Rate limiting
- [ ] Error handling

### Task 7: DTOs & Validation ✅
- [ ] ValidateQrDto
- [ ] QrResponseDto
- [ ] BillResponseDto
- [ ] BillItemResponseDto
- [ ] Input validation rules

### Task 8: Testing ✅
- [ ] Unit tests for QR service
- [ ] Unit tests for Session service
- [ ] Unit tests for Bill service
- [ ] Integration tests for endpoints
- [ ] E2E tests for complete flow

## API Specification

### POST /api/v1/public/qr/validate

**Request:**
```json
{
  "token": "eyJhbGc...signed-token"
}
```

**Response (200):**
```json
{
  "sessionId": "uuid",
  "sessionToken": "secure-session-token",
  "expiresAt": "2024-01-01T12:00:00Z",
  "bill": {
    "id": "uuid",
    "tableNumber": 1,
    "status": "OPEN",
    "subtotal": "450.00",
    "taxAmount": "40.50",
    "grandTotal": "490.50",
    "remainingBalance": "490.50",
    "currency": "TRY"
  }
}
```

**Errors:**
- 400: Invalid token
- 400: Expired token
- 404: Bill not found
- 429: Rate limit exceeded

### GET /api/v1/public/bills/:billId

**Headers:**
```
X-Session-Token: secure-session-token
```

**Response (200):**
```json
{
  "id": "uuid",
  "tableNumber": 1,
  "status": "OPEN",
  "subtotal": "450.00",
  "taxAmount": "40.50",
  "serviceCharge": "0.00",
  "grandTotal": "490.50",
  "remainingBalance": "490.50",
  "currency": "TRY",
  "items": [
    {
      "id": "uuid",
      "name": "Izgara Köfte",
      "quantity": 2,
      "unitPrice": "120.00",
      "total": "261.60",
      "paidQuantity": 0,
      "remainingQuantity": 2,
      "canPay": true
    }
  ],
  "openedAt": "2024-01-01T10:00:00Z"
}
```

**Errors:**
- 401: Invalid session
- 401: Expired session
- 403: Session not associated with bill
- 404: Bill not found
- 429: Rate limit exceeded

## Security Considerations

### QR Token Security
- Signed with HMAC-SHA256
- Contains: tableId, timestamp
- Expiration: 30 minutes (configurable)
- One-time use or rate-limited
- Replay attack prevention

### Session Security
- Cryptographically random token
- Stored in database + Redis
- Expiration: 1 hour (configurable)
- IP address tracking
- User agent tracking
- Session invalidation on suspicious activity

### Rate Limiting
- QR validation: 10 requests/minute per IP
- Bill viewing: 30 requests/minute per session
- Global: 100 requests/15min per IP

## Database Changes

No schema changes needed. Using existing:
- `Table` entity (qrSecret field)
- `Bill` entity
- `BillItem` entity
- `CustomerSession` entity

## Testing Strategy

### Unit Tests

**QR Service:**
- Generate valid token
- Validate valid token
- Reject invalid signature
- Reject expired token
- Prevent replay attack

**Session Service:**
- Create session
- Validate session token
- Check expiration
- Session cleanup

**Bill Service:**
- Get bill with items
- Calculate remaining balance
- Validate session-bill association

### Integration Tests

**QR Validation:**
- Valid QR → creates session
- Invalid QR → returns 400
- Expired QR → returns 400
- Rate limit → returns 429

**Bill Viewing:**
- Valid session → returns bill
- Invalid session → returns 401
- Expired session → returns 401
- Wrong bill → returns 403

### E2E Tests

**Complete Flow:**
1. Generate QR for table
2. Validate QR
3. Receive session token
4. View bill with session
5. Session expires
6. View bill fails

## Acceptance Criteria

### Functional
- [x] QR token can be generated for any table
- [x] QR token validation works correctly
- [x] Session is created on valid QR
- [x] Session token is returned
- [x] Bill can be viewed with valid session
- [x] Session expiration is enforced
- [x] Invalid tokens are rejected
- [x] Rate limiting works

### Non-Functional
- [x] Response time <100ms
- [x] All endpoints documented in Swagger
- [x] All operations audit logged
- [x] TypeScript strict mode
- [x] >80% test coverage
- [x] No sensitive data in logs

### Security
- [x] QR tokens are signed
- [x] Sessions are secure
- [x] Rate limiting active
- [x] Input validation works
- [x] Session-bill association validated

## Files to Create

1. `src/modules/qr/qr.module.ts`
2. `src/modules/qr/qr.controller.ts`
3. `src/modules/qr/qr.service.ts`
4. `src/modules/qr/dto/validate-qr.dto.ts`
5. `src/modules/qr/dto/qr-response.dto.ts`
6. `src/modules/session/session.module.ts`
7. `src/modules/session/session.service.ts`
8. `src/modules/session/session.guard.ts`
9. `src/modules/session/session.decorator.ts`
10. `src/modules/bill/bill.module.ts`
11. `src/modules/bill/bill.controller.ts`
12. `src/modules/bill/bill.service.ts`
13. `src/modules/bill/bill.repository.ts`
14. `src/modules/bill/dto/bill-response.dto.ts`
15. `src/modules/bill/dto/bill-item-response.dto.ts`

## Risks & Mitigations

### Risk 1: QR Token Replay
**Mitigation**: Store used tokens in Redis with TTL

### Risk 2: Session Hijacking
**Mitigation**: Track IP and user agent, invalidate on change

### Risk 3: Performance
**Mitigation**: Cache sessions in Redis, optimize queries

### Risk 4: Rate Limit Bypass
**Mitigation**: Multiple rate limit strategies (IP, session, global)

## Next Steps After Phase 2

Phase 3 will add:
- Payment initiation
- Idempotency
- Full payment type
- Remaining balance payment
- Provider abstraction

---

**Status**: Ready to implement
**Estimated Time**: 4-6 hours
**Dependencies**: Phase 1 (✅ Complete)
**Blocks**: Phase 3, 4, 5, 6, 7, 8
