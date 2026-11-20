import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { RateLimit, RateLimits } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { RateLimitInterceptor } from '../common/interceptors/rate-limit.interceptor';
import { AssistantService } from './assistant.service';
import type { AssistantResponse } from './assistant.service';

interface ChatDto {
  message: string;
}

@Controller('assistant')
export class AssistantController {
  constructor(private assistant: AssistantService) {}

  @Post('chat')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(RateLimitInterceptor)
  @RateLimits({ points: 20, durationSeconds: 3600 }, { points: 6, durationSeconds: 60 })
  async chat(@User() user: any, @Body() body: ChatDto): Promise<AssistantResponse> {
    if (!body.message || body.message.trim().length === 0) {
      return { reply: 'Please ask a question about our products.', products: [] };
    }
    if (body.message.length > 500) {
      throw new BadRequestException('Message too long. Please keep it under 500 characters.');
    }
    return this.assistant.chat(user?.sub, body.message);
  }
}
