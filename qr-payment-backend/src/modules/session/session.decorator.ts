/**
 * Session Decorator
 * Extract session data from request
 */

import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequestWithSession } from './session.guard';

export const Session = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithSession>();
    return request.session;
  },
);
