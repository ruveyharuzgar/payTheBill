/**
 * Cryptographic utility functions
 * Used for QR token generation, webhook signature verification, etc.
 */

import * as crypto from 'crypto';

export class CryptoUtil {
  /**
   * Generate a secure random token
   */
  static generateToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Generate HMAC signature
   */
  static generateHmacSignature(payload: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  /**
   * Verify HMAC signature
   */
  static verifyHmacSignature(payload: string, signature: string, secret: string): boolean {
    const expectedSignature = this.generateHmacSignature(payload, secret);
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  }

  /**
   * Generate signed token with expiration
   * Format: {data}.{timestamp}.{signature}
   */
  static generateSignedToken(data: Record<string, unknown> | { tableId: string }, secret: string): string {
    const timestamp = Date.now();
    const payload = JSON.stringify({ data, timestamp });
    const signature = this.generateHmacSignature(payload, secret);
    
    const token = Buffer.from(payload).toString('base64url');
    return `${token}.${signature}`;
  }

  /**
   * Verify and decode signed token
   * Returns null if invalid or expired
   */
  static verifySignedToken(
    token: string,
    secret: string,
    maxAgeSeconds: number,
  ): Record<string, unknown> | null {
    try {
      const [encodedPayload, signature] = token.split('.');
      if (!encodedPayload || !signature) {
        return null;
      }

      const payload = Buffer.from(encodedPayload, 'base64url').toString('utf-8');
      
      // Verify signature
      if (!this.verifyHmacSignature(payload, signature, secret)) {
        return null;
      }

      const parsed = JSON.parse(payload);
      const { data, timestamp } = parsed;

      // Check expiration
      const age = (Date.now() - timestamp) / 1000;
      if (age > maxAgeSeconds) {
        return null;
      }

      return data;
    } catch {
      return null;
    }
  }

  /**
   * Hash password or sensitive data
   */
  static hash(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Mask sensitive data for logging
   */
  static maskCardNumber(cardNumber: string): string {
    if (!cardNumber || cardNumber.length < 4) {
      return '****';
    }
    const last4 = cardNumber.slice(-4);
    return `****${last4}`;
  }

  /**
   * Mask email for logging
   */
  static maskEmail(email: string): string {
    const [local, domain] = email.split('@');
    if (!local || !domain) {
      return '***@***.***';
    }
    const maskedLocal = local.length > 2 ? `${local[0]}***${local[local.length - 1]}` : '***';
    return `${maskedLocal}@${domain}`;
  }

  /**
   * Generate UUID v4
   */
  static generateUuid(): string {
    return crypto.randomUUID();
  }
}
