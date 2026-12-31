import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Public, RateLimit } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CheckoutService } from './checkout.service';
import { CheckoutDto, CouponValidateDto, PaymentMethod } from './dto/checkout.dto';

@Controller('checkout')
@UseGuards(JwtAuthGuard)
export class CheckoutController {
  constructor(private checkout: CheckoutService) {}

  @Post('coupon/validate')
  @RateLimit(30, 60)
  async validateCoupon(@User() user: any, @Body() dto: CouponValidateDto) {
    return this.checkout.validateCoupon(dto.code, user.sub);
  }

  @Post('order')
  @RateLimit(20, 60)
  async createOrder(@User() user: any, @Body() dto: CheckoutDto) {
    const order = await this.checkout.checkout(user.sub, dto, dto.cardNumber);
    // PayHere confirmation is finalized by webhook after payment.
    if (dto.paymentMethod !== PaymentMethod.PAYHERE) {
      await this.checkout.notifyOrderPlaced(order.id, user.sub);
    }
    return order;
  }

  @Public()
  @Post('payhere/notify')
  @HttpCode(200)
  @RateLimit(120, 60)
  async payHereNotify(@Body() body: Record<string, string>) {
    return this.checkout.handlePayHereNotify(body ?? {});
  }
}
