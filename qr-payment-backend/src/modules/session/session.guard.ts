/**
 * Session Guard
 * Validates session token from request headers
 */

import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { SessionService } from './session.service';
import { InvalidSessionException } from '../../common/exceptions/base.exception';

// Extend Express Request to include session
export interface RequestWithSession extends Request {
  session: {
    id: string;
    billId: string;
    token: string;
  };
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly sessionService: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithSession>();
    
    // Extract session token from header
    const token = request.headers['x-session-token'] as string;

    if (!token) {
      throw new InvalidSessionException('Session token required');
    }

    // Validate session
    const session = await this.sessionService.validateSession(token);

    // Attach session to request
    request.session = {
      id: session.id,
      billId: session.billId,
      token: session.token,
    };

    return true;
  }
}
