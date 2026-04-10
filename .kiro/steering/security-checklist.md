---
inclusion: always
---

# Security Checklist

## Input Validation

- [ ] All DTOs validated with class-validator
- [ ] Zod schemas for complex validation
- [ ] Sanitize user inputs
- [ ] Validate UUIDs format
- [ ] Validate amounts (positive, reasonable range)
- [ ] Validate dates (not in past for expiry)
- [ ] Validate enum values
- [ ] Reject unexpected fields

## Authentication & Authorization

- [ ] QR token signed with secret
- [ ] QR token expiration enforced
- [ ] Session token validated on every request
- [ ] Session expiration enforced
- [ ] Admin endpoints protected with JWT
- [ ] Role-based access control
- [ ] Webhook signature verification
- [ ] API key for internal endpoints

## Data Protection

- [ ] No raw card data stored
- [ ] PCI DSS compliance
- [ ] Sensitive data masked in logs
- [ ] Secrets in environment variables
- [ ] Database credentials encrypted
- [ ] TLS/HTTPS enforced
- [ ] Secure cookie settings
- [ ] CORS properly configured

## Rate Limiting

- [ ] Global rate limit: 100 req/15min per IP
- [ ] Session rate limit: 50 req/15min
- [ ] Payment rate limit: 5 req/15min per session
- [ ] Webhook rate limit: 1000 req/min
- [ ] Brute force protection
- [ ] DDoS mitigation

## SQL Injection Prevention

- [ ] Use Prisma ORM exclusively
- [ ] No raw SQL queries
- [ ] Parameterized queries only
- [ ] Input validation before DB queries

## XSS Prevention

- [ ] Sanitize all user inputs
- [ ] Content-Type headers set correctly
- [ ] CSP headers configured
- [ ] No eval() or Function() constructor
- [ ] Escape output in responses

## CSRF Prevention

- [ ] CSRF tokens for state-changing operations
- [ ] SameSite cookie attribute
- [ ] Origin header validation
- [ ] Referer header validation

## Logging Security

### Never Log
- Card numbers
- CVV codes
- Passwords
- API keys
- Session tokens (full)
- Personal identification numbers

### Always Mask
```typescript
// ✅ Correct
logger.info('Payment initiated', {
  cardLast4: '4242',
  amount: '100.00'
});

// ❌ Wrong
logger.info('Payment initiated', {
  cardNumber: '4242424242424242',
  cvv: '123'
});
```

## Error Handling

- [ ] No stack traces in production responses
- [ ] Generic error messages to client
- [ ] Detailed errors in logs only
- [ ] No sensitive data in error messages
- [ ] Proper HTTP status codes

## Dependency Security

- [ ] Regular npm audit
- [ ] Automated dependency updates
- [ ] No known vulnerabilities
- [ ] Pin dependency versions
- [ ] Review new dependencies

## Environment Security

- [ ] .env not committed to git
- [ ] .env.example provided
- [ ] Secrets rotation policy
- [ ] Different secrets per environment
- [ ] Secure secret storage (AWS Secrets Manager, etc.)

## Network Security

- [ ] HTTPS only
- [ ] TLS 1.2+ only
- [ ] Strong cipher suites
- [ ] HSTS header
- [ ] Secure headers (Helmet.js)

## Database Security

- [ ] Least privilege principle
- [ ] Separate read/write users
- [ ] Connection pooling limits
- [ ] Query timeout configured
- [ ] Backup encryption
- [ ] Access logs enabled

## Redis Security

- [ ] Password protected
- [ ] No public access
- [ ] TLS connection
- [ ] Key expiration set
- [ ] Memory limits configured

## Webhook Security

- [ ] Signature verification mandatory
- [ ] Timestamp validation (prevent replay)
- [ ] IP whitelist (if provider supports)
- [ ] Rate limiting
- [ ] Idempotent processing

## Admin Endpoints Security

- [ ] Strong authentication
- [ ] Role-based access
- [ ] Audit logging
- [ ] IP whitelist (optional)
- [ ] MFA recommended

## Monitoring & Alerting

- [ ] Failed login attempts monitored
- [ ] Unusual payment patterns detected
- [ ] High error rate alerts
- [ ] Security event logging
- [ ] Intrusion detection

## Incident Response

- [ ] Security incident playbook
- [ ] Contact list maintained
- [ ] Backup and recovery tested
- [ ] Rollback procedure documented
- [ ] Post-mortem process

## Compliance

- [ ] PCI DSS requirements reviewed
- [ ] GDPR compliance (if applicable)
- [ ] Data retention policy
- [ ] Right to deletion implemented
- [ ] Privacy policy updated

## Code Security

- [ ] No hardcoded secrets
- [ ] No commented-out sensitive code
- [ ] Security linting enabled
- [ ] Code review for security
- [ ] Static analysis tools

## Deployment Security

- [ ] Secure CI/CD pipeline
- [ ] Environment isolation
- [ ] Secrets injection at runtime
- [ ] Container security scanning
- [ ] Minimal base images

## Testing Security

- [ ] Security test cases
- [ ] Penetration testing
- [ ] Vulnerability scanning
- [ ] Load testing with security focus
- [ ] Chaos engineering

## Documentation Security

- [ ] No secrets in documentation
- [ ] Security architecture documented
- [ ] Threat model documented
- [ ] Security contacts listed
- [ ] Responsible disclosure policy
