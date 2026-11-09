import { Body, Controller, Get, Post, Req, Res, UseGuards, UseInterceptors } from '@nestjs/common';
import { Public, RateLimit } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { RateLimitInterceptor } from '../common/interceptors/rate-limit.interceptor';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { Request, Response } from 'express';

@Controller('auth')
@UseInterceptors(RateLimitInterceptor)
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @RateLimit(5, 60)
  @Post('register')
  async register(@Body() dto: RegisterDto, @Res() res: Response) {
    return this.auth.register(dto, res);
  }

  @Public()
  @RateLimit(10, 60)
  @Post('login')
  async login(@Body() dto: LoginDto, @Res() res: Response) {
    return this.auth.login(dto, res);
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    return this.auth.logout(req.cookies?.['refresh_token'], res);
  }

  @Public()
  @RateLimit(10, 60)
  @Post('refresh')
  async refresh(@Req() req: Request, @Res() res: Response) {
    return this.auth.refresh(req.cookies?.['refresh_token'], res);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@User() user: any) {
    return { user };
  }
}
