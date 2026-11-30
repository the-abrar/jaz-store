import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';

export interface RequestUser {
  sub: string;
  email: string;
  name: string;
  role: string;
}

export const User = createParamDecorator(
  (data: keyof RequestUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = (request as { user?: RequestUser }).user;
    if (!user) {
      return null;
    }
    return data ? (user as RequestUser)[data] : user;
  },
);
