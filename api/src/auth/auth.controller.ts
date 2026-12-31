import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Public, RateLimit } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password-reset.dto';
import { Request, Response } from 'express';

@Controller('auth')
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

  @Public()
  @RateLimit(5, 60)
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.requestPasswordReset(dto.email);
  }

  @Public()
  @RateLimit(10, 60)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto.email, dto.token, dto.password);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@User() user: any) {
    return { user };
  }
}
