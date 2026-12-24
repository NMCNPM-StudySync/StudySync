import nodemailer from 'nodemailer';
import { env, type EmailAuthConfig } from '../config/env';

/** Một email giao dịch đã dựng sẵn nội dung. */
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Giao diện gửi email dùng chung; test truyền bản giả để không gọi SMTP thật. */
export interface MailSender {
  /** Có gửi thật hay không (cờ `EMAIL_AUTH_ENABLED`). */
  readonly enabled: boolean;
  send(message: MailMessage): Promise<void>;
}

/** Thời gian chờ SMTP (ms): tránh treo tiến trình khi Gmail chậm hoặc mất kết nối. */
export const SMTP_TIMEOUTS = {
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 20_000,
} as const;

/** Bản dùng khi tắt cờ: không gửi gì, không ném lỗi. */
export class DisabledMailSender implements MailSender {
  public readonly enabled = false;

  public async send(): Promise<void> {
    // Cờ EMAIL_AUTH_ENABLED=false: bỏ qua, không gọi SMTP.
  }
}

type Transport = { sendMail(options: Record<string, unknown>): Promise<unknown> };

export class SmtpMailSender implements MailSender {
  public readonly enabled = true;
  private readonly transport: Transport;

  constructor(
    config: NonNullable<EmailAuthConfig['smtp']>,
    private readonly from: string,
    transport?: Transport,
  ) {
    this.transport =
      transport ??
      nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        requireTLS: !config.secure,
        auth: { user: config.user, pass: config.pass },
        ...SMTP_TIMEOUTS,
        // Không cho nội dung email đọc tệp hay URL ngoài.
        disableFileAccess: true,
        disableUrlAccess: true,
      });
  }

  public async send(message: MailMessage): Promise<void> {
    await this.transport.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  }
}

export function createMailSender(config: EmailAuthConfig = env.emailAuth): MailSender {
  if (!config.enabled || !config.smtp || !config.from) {
    return new DisabledMailSender();
  }
  return new SmtpMailSender(config.smtp, config.from);
}

/**
 * Mô tả lỗi gửi mail an toàn để ghi log: chỉ lấy tên lỗi, mã lỗi và mã phản hồi SMTP.
 * Không ghi `message`, `response` hay cấu hình vì có thể chứa địa chỉ nhận, token trong nội dung hoặc thông tin đăng nhập.
 */
export function describeMailError(err: unknown): string {
  if (typeof err !== 'object' || err === null) {
    return 'UnknownError';
  }
  const e = err as { name?: unknown; code?: unknown; responseCode?: unknown; command?: unknown };
  const parts = [typeof e.name === 'string' ? e.name : 'Error'];
  if (typeof e.code === 'string' && /^[A-Z0-9_]{1,40}$/.test(e.code)) parts.push(e.code);
  if (typeof e.responseCode === 'number') parts.push(String(e.responseCode));
  if (typeof e.command === 'string' && /^[A-Z ]{1,20}$/.test(e.command)) parts.push(e.command);
  return parts.join(' ');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildLayout(input: {
  displayName: string;
  intro: string;
  actionLabel: string;
  link: string;
  validity: string;
  ignoreNote: string;
}): { text: string; html: string } {
  const text = [
    `Chào ${input.displayName},`,
    '',
    input.intro,
    '',
    `${input.actionLabel}: ${input.link}`,
    '',
    input.validity,
    input.ignoreNote,
    '',
    'StudySync',
  ].join('\n');

  const name = escapeHtml(input.displayName);
  const link = escapeHtml(input.link);
  const html = `<!doctype html>
<html lang="vi">
  <body style="margin:0;padding:24px;background:#f5f7fb;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px">
      <h1 style="margin:0 0 16px;font-size:20px;color:#2563eb">StudySync</h1>
      <p>Chào ${name},</p>
      <p>${escapeHtml(input.intro)}</p>
      <p style="margin:24px 0">
        <a href="${link}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:bold">${escapeHtml(input.actionLabel)}</a>
      </p>
      <p style="font-size:13px;color:#4b5563">Nếu nút không bấm được, sao chép liên kết sau vào trình duyệt:<br><span style="word-break:break-all">${link}</span></p>
      <p style="font-size:13px;color:#4b5563">${escapeHtml(input.validity)} ${escapeHtml(input.ignoreNote)}</p>
    </div>
  </body>
</html>`;
  return { text, html };
}

export function buildVerifyEmailMessage(input: {
  to: string;
  displayName: string;
  link: string;
}): MailMessage {
  return {
    to: input.to,
    subject: 'StudySync - Xác thực địa chỉ email',
    ...buildLayout({
      displayName: input.displayName,
      intro: 'Cảm ơn bạn đã đăng ký StudySync. Vui lòng xác thực địa chỉ email của bạn.',
      actionLabel: 'Xác thực email',
      link: input.link,
      validity: 'Liên kết có hiệu lực trong 24 giờ và chỉ dùng được một lần.',
      ignoreNote: 'Nếu bạn không đăng ký tài khoản, hãy bỏ qua email này.',
    }),
  };
}

export function buildResetPasswordMessage(input: {
  to: string;
  displayName: string;
  link: string;
  validMinutes: number;
}): MailMessage {
  return {
    to: input.to,
    subject: 'StudySync - Đặt lại mật khẩu',
    ...buildLayout({
      displayName: input.displayName,
      intro: 'Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản StudySync của bạn.',
      actionLabel: 'Đặt lại mật khẩu',
      link: input.link,
      validity: `Liên kết có hiệu lực trong ${input.validMinutes} phút và chỉ dùng được một lần.`,
      ignoreNote:
        'Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này; mật khẩu hiện tại vẫn giữ nguyên.',
    }),
  };
}
