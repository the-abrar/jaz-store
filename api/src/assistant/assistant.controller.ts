import { BadRequestException, Body, Controller, Post, Req, UseInterceptors } from '@nestjs/common';
import { Public, RateLimit, RateLimits } from '../common/decorators';
import { RateLimitInterceptor } from '../common/interceptors/rate-limit.interceptor';
import { AssistantService } from './assistant.service';
import type { AssistantResponse } from './assistant.service';

function extractUserIdFromRequest(req: any): string | undefined {
  const auth = req?.headers?.authorization ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : undefined;
  if (!token) return undefined;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return undefined;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const obj = JSON.parse(Buffer.from(base64, 'base64').toString('utf8'));
    return obj && (obj.sub ?? obj.id) ? String(obj.sub ?? obj.id) : undefined;
  } catch {
    return undefined;
  }
}

interface ChatDto {
  message: string;
  messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

@Controller('assistant')
export class AssistantController {
  constructor(private assistant: AssistantService) {}

  @Post('chat')
  @Public()
  @UseInterceptors(RateLimitInterceptor)
  @RateLimits({ points: 20, durationSeconds: 3600 }, { points: 6, durationSeconds: 60 })
  async chat(@Body() body: ChatDto, @Req() req: any): Promise<AssistantResponse> {
    if (!body.message || body.message.trim().length === 0) {
      return { reply: 'Please ask a question about our products.', products: [], actions: [] };
    }
    if (body.message.length > 500) {
      throw new BadRequestException('Message too long. Please keep it under 500 characters.');
    }
    return this.assistant.chat(extractUserIdFromRequest(req), body.message, body.messages ?? []);
  }
}
