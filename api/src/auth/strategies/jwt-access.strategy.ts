import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { PrismaService } from '../../common/prisma/prisma.service';
import { config } from '../../config/env';
import { ExtractJwt, Strategy } from 'passport-jwt';

// Short-lived cache for the per-request user / ban lookup so authenticated
// endpoints don't hit the database for the user on every request.
const userCache = new Map<string, { value: any; expiresAt: number }>();
const USER_CACHE_TTL_MS = 5000;

function getCachedUser(prisma: PrismaService, id: string): Promise<any> {
  const now = Date.now();
  const entry = userCache.get(id);
  if (entry && now < entry.expiresAt) return Promise.resolve(entry.value);
  return prisma.user.findUnique({ where: { id } }).then((user) => {
    userCache.set(id, { value: user, expiresAt: now + USER_CACHE_TTL_MS });
    return user;
  });
}

const tokenExtractor = (req: any): string | null => {
  const fromHeader = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
  if (fromHeader) {
    return fromHeader;
  }
  return req?.cookies?.['access_token'] ?? null;
};

@Injectable()
export class JwtAccessStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: tokenExtractor,
      ignoreExpiration: false,
      secretOrKey: config.jwtAccessSecret,
    });
  }

  async validate(payload: { sub: string; email: string; role: string }) {
    const user = await getCachedUser(this.prisma, payload.sub);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    if (user.banned) {
      throw new UnauthorizedException('Account is banned. Contact support.');
    }
    return { sub: user.id, email: user.email, name: user.name, role: user.role };
  }
}
