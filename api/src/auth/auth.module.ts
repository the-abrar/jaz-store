import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import type { JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PrismaModule } from '../common/prisma/prisma.module';
import { config } from '../config/env';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAccessStrategy } from './strategies/jwt-access.strategy';

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    JwtModule.register({
      secret: config.jwtAccessSecret,
      signOptions: {
        expiresIn: config.jwtAccessExpiresIn as JwtSignOptions['expiresIn'],
      },
    }),
  ],
  providers: [AuthService, JwtAccessStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
