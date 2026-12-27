import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.from = config.get<string>('SMTP_FROM') ?? 'Pardeh <hello@pardeh.example>';
    this.transporter = nodemailer.createTransport({
      host: config.get<string>('SMTP_HOST') ?? 'localhost',
      port: config.get<number>('SMTP_PORT') ?? 1025,
      secure: false,
      connectionTimeout: 1200,
      greetingTimeout: 1200,
      socketTimeout: 2000,
    });
  }

  async send(message: EmailMessage): Promise<boolean> {
    try {
      await this.transporter.sendMail({ from: this.from, ...message });
      return true;
    } catch (error) {
      this.logger.warn(
        `Email delivery skipped (${message.to}): ${error instanceof Error ? error.message : 'unknown error'}`,
      );
      return false;
    }
  }
}
