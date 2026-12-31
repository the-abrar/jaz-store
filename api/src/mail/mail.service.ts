import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { config } from '../config/env';

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

@Injectable()
export class MailService {
  private readonly resend: Resend | null;
  private readonly from: string;
  private readonly logger = new Logger(MailService.name);

  constructor() {
    this.from = config.resendFromEmail || 'JAz Store <onboarding@resend.dev>';
    const apiKey = config.resendApiKey;
    this.resend = apiKey ? new Resend(apiKey) : null;
  }

  isEnabled(): boolean {
    return this.resend !== null;
  }

  async sendMail(input: SendMailInput): Promise<{ id?: string; stub?: boolean }> {
    const { to, subject, html, text } = input;

    if (!this.resend) {
      this.logger.log(`[mail:stub] to=${to} subject="${subject}"`);
      if (text) this.logger.debug(`[mail:stub] ${text}`);
      return { stub: true, id: 'stub' };
    }

    try {
      const res = await this.resend.emails.send({
        from: this.from,
        to,
        subject,
        html,
        ...(text ? { text } : {}),
      });

      if (res.error) {
        this.logger.error(`Resend send failed: ${res.error.message}`);
        throw new Error(res.error.message);
      }

      return { id: res.data?.id };
    } catch (err) {
      this.logger.error(
        `Failed to send email to ${to}: ${err instanceof Error ? err.message : String(err)}`,
      );
      throw err;
    }
  }
}
