import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { PrismaService } from '../../common/prisma/prisma.service';
import { config } from '../../config/env';
import { ExtractJwt, Strategy } from 'passport-jwt';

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
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    if (user.banned) {
      throw new UnauthorizedException('Account is banned. Contact support.');
    }
    return { sub: user.id, email: user.email, name: user.name, role: user.role };
  }
}
