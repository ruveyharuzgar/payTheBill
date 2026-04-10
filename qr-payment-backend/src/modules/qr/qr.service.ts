/**
 * QR Service
 * Handles QR token generation and validation
 */

import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../config/config.service';
import { AppLoggerService } from '../../logger/logger.service';
import { CryptoUtil } from '../../common/utils/crypto.util';
import { InvalidQRTokenException, ExpiredQRTokenException } from '../../common/exceptions/base.exception';

interface QRTokenData {
  tableId: string;
}

@Injectable()
export class QrService {
  private readonly logger = new AppLoggerService();

  constructor(private readonly configService: AppConfigService) {
    this.logger.setContext('QrService');
  }

  /**
   * Generate QR token for a table
   * Token format: base64(payload).signature
   */
  generateQrToken(tableId: string): string {
    const data: QRTokenData = { tableId };
    const secret = this.configService.qrTokenSecret;
    
    const token = CryptoUtil.generateSignedToken(data, secret);
    
    this.logger.debug('QR token generated', { tableId });
    
    return token;
  }

  /**
   * Validate QR token and extract table ID
   * Throws exception if invalid or expired
   */
  validateQrToken(token: string): string {
    const secret = this.configService.qrTokenSecret;
    const maxAge = this.configService.qrTokenExpiration;

    try {
      const data = CryptoUtil.verifySignedToken(token, secret, maxAge);

      if (!data) {
        this.logger.warn('Invalid QR token', { token: token.substring(0, 20) });
        throw new InvalidQRTokenException();
      }

      const { tableId } = data as unknown as QRTokenData;

      if (!tableId) {
        this.logger.warn('QR token missing tableId', { data });
        throw new InvalidQRTokenException('Token missing required data');
      }

      this.logger.log('QR token validated', { tableId });

      return tableId;
    } catch (error) {
      if (error instanceof InvalidQRTokenException) {
        throw error;
      }

      // Token expired or invalid
      this.logger.warn('QR token validation failed', {
        error: (error as Error).message,
      });

      throw new ExpiredQRTokenException();
    }
  }
}
