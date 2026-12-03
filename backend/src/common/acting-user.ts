import {
  createParamDecorator,
  ExecutionContext,
  Injectable,
  NestMiddleware,
  UnauthorizedException
} from '@nestjs/common';
import type { Role } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';

export interface ActingUser {
  id: number;
  role: Role;
}

type RequestWithUser = Request & { user?: ActingUser };

/**
 * TEMPORARY (M2 only): picks the caller from the `X-User-Id` header, default 1 (the seeded student).
 * Anyone can impersonate anyone, so this must never ship. M3 replaces it with a JWT guard that fills
 * `request.user` the same way; services and controllers do not change.
 */
@Injectable()
export class DevActingUserMiddleware implements NestMiddleware {
  constructor(private readonly prisma: PrismaService) {}

  async use(req: RequestWithUser, _res: Response, next: NextFunction) {
    const header = req.header('x-user-id') ?? '1';
    const id = Number(header);
    const user = Number.isInteger(id)
      ? await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } })
      : null;
    if (!user) {
      return next(new UnauthorizedException('Unknown user'));
    }
    req.user = user;
    next();
  }
}

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): ActingUser => {
  const user = ctx.switchToHttp().getRequest<RequestWithUser>().user;
  if (!user) {
    throw new UnauthorizedException();
  }
  return user;
});
