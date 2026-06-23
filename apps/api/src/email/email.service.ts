import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

import {
  renderInvitationEmail,
  type InvitationEmailTemplateInput,
} from './templates/invitation-email';

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export type SendEmailResult = {
  provider: 'resend' | 'log';
  id: string | null;
};

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private resendClient: Resend | null = null;

  constructor(private readonly configService: ConfigService) {}

  async sendWorkspaceInvitation(
    to: string,
    input: InvitationEmailTemplateInput,
  ) {
    const email = renderInvitationEmail(input);

    return this.sendEmail({
      to,
      subject: email.subject,
      html: email.html,
      text: email.text,
    });
  }

  async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    const recipient = this.normalizeEmail(input.to, 'recipient');

    if (this.getDeliveryMode() === 'log') {
      this.logger.log(
        [
          'EMAIL_DELIVERY_MODE=log: email was not sent.',
          `To: ${recipient}`,
          `Subject: ${input.subject}`,
          input.text ? `Text:\n${input.text}` : 'Text: [empty]',
        ].join('\n'),
      );

      return {
        provider: 'log',
        id: null,
      };
    }

    const from = this.getSender();
    const resend = this.getResendClient();

    try {
      const result = await resend.emails.send({
        from,
        to: recipient,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });

      if (result.error) {
        this.logger.error(
          `Resend rejected email to ${recipient}: ${this.formatProviderError(
            result.error,
          )}`,
        );
        throw new BadGatewayException('Email provider rejected the message');
      }

      return {
        provider: 'resend',
        id: result.data?.id ?? null,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error(
        `Failed to send email to ${recipient}: ${this.formatUnknownError(
          error,
        )}`,
      );
      throw new BadGatewayException('Email could not be sent');
    }
  }

  private getResendClient() {
    if (this.resendClient) {
      return this.resendClient;
    }

    const apiKey = this.configService.get<string>('RESEND_API_KEY')?.trim();

    if (!apiKey) {
      this.logger.error('RESEND_API_KEY is not configured');
      throw new ServiceUnavailableException('Email service is not configured');
    }

    this.resendClient = new Resend(apiKey);

    return this.resendClient;
  }

  private getDeliveryMode() {
    const mode =
      this.configService
        .get<string>('EMAIL_DELIVERY_MODE')
        ?.trim()
        .toLowerCase() || 'resend';

    if (mode !== 'resend' && mode !== 'log') {
      this.logger.error(
        `EMAIL_DELIVERY_MODE must be either "resend" or "log", received "${mode}"`,
      );
      throw new ServiceUnavailableException(
        'Email service is not configured correctly',
      );
    }

    return mode;
  }

  private getSender() {
    const sender = this.configService.get<string>('EMAIL_FROM')?.trim();

    if (!sender) {
      this.logger.error('EMAIL_FROM is not configured');
      throw new ServiceUnavailableException('Email sender is not configured');
    }

    const senderEmail = this.extractEmailAddress(sender);

    if (!this.isEmail(senderEmail)) {
      this.logger.error('EMAIL_FROM is not a valid sender address');
      throw new ServiceUnavailableException(
        'Email sender is not configured correctly',
      );
    }

    return sender;
  }

  private normalizeEmail(value: string, label: 'recipient') {
    const email = value.trim().toLowerCase();

    if (!this.isEmail(email)) {
      throw new BadRequestException(`Invalid email ${label}`);
    }

    return email;
  }

  private extractEmailAddress(value: string) {
    const match = value.match(/<([^<>]+)>$/);

    return match?.[1]?.trim() ?? value;
  }

  private isEmail(value: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  private formatProviderError(error: unknown) {
    if (typeof error === 'object' && error !== null) {
      const typedError = error as {
        name?: unknown;
        message?: unknown;
        statusCode?: unknown;
      };

      return JSON.stringify({
        name: typedError.name,
        message: typedError.message,
        statusCode: typedError.statusCode,
      });
    }

    return String(error);
  }

  private formatUnknownError(error: unknown) {
    if (error instanceof Error) {
      return error.message;
    }

    return String(error);
  }
}
