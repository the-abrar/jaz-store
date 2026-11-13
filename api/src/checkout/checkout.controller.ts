import { Body, Controller, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { RateLimit } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { RateLimitInterceptor } from '../common/interceptors/rate-limit.interceptor';
import { CheckoutService } from './checkout.service';
import { CheckoutDto, CouponValidateDto, PaymentMethod } from './dto/checkout.dto';

@Controller('checkout')
@UseGuards(JwtAuthGuard)
@UseInterceptors(RateLimitInterceptor)
export class CheckoutController {
  constructor(private checkout: CheckoutService) {}

  @Post('coupon/validate')
  @RateLimit(10, 60)
  async validateCoupon(@User() user: any, @Body() dto: CouponValidateDto) {
    return this.checkout.validateCoupon(dto.code, user.sub);
  }

  @Post('order')
  @RateLimit(5, 60)
  async createOrder(@User() user: any, @Body() dto: CheckoutDto) {
    const order = await this.checkout.checkout(user.sub, dto, dto.cardNumber);
    await this.checkout.notifyOrderPlaced(order.id, user.sub);
    return order;
  }
}
