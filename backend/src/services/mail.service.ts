import { OAuth2Client } from 'google-auth-library';
import nodemailer from 'nodemailer';
import {
  env,
  parseSenderAddress,
  type BrevoConfig,
  type EmailAuthConfig,
  type GmailApiConfig,
  type ParsedEmailAddress,
} from '../config/env';

/** Một email giao dịch đã dựng sẵn nội dung. */
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Giao diện gửi email dùng chung; test truyền bản giả để không gọi mạng thật. */
export interface MailSender {
  /** Có gửi thật hay không (cờ `EMAIL_AUTH_ENABLED`). */
  readonly enabled: boolean;
  send(message: MailMessage): Promise<void>;
}

/** Thời gian chờ SMTP (ms): tránh treo tiến trình khi máy chủ SMTP chậm hoặc mất kết nối. */
export const SMTP_TIMEOUTS = {
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 20_000,
} as const;

/** Thời gian chờ HTTP API gửi mail qua cổng 443 (ms). */
export const HTTP_MAIL_TIMEOUT_MS = 15_000;

const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';
const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

/** Lỗi gửi mail có mã hóa an toàn cho log (không chứa email nhận, token hay API key). */
export class MailProviderError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly responseCode?: number,
  ) {
    super(message);
    this.name = 'MailProviderError';
  }
}

/** Bản dùng khi tắt cờ: không gửi gì, không ném lỗi. */
export class DisabledMailSender implements MailSender {
  public readonly enabled = false;

  public async send(): Promise<void> {
    // Cờ EMAIL_AUTH_ENABLED=false: bỏ qua, không gọi mạng.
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

/** Gửi email giao dịch qua Brevo Transactional API v3 (HTTPS cổng 443). */
export class BrevoMailSender implements MailSender {
  public readonly enabled = true;
  private readonly sender: ParsedEmailAddress;

  constructor(
    private readonly config: BrevoConfig,
    from: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {
    const parsed = parseSenderAddress(from);
    if (!parsed) {
      throw new MailProviderError('EMAIL_FROM không hợp lệ cho Brevo API', 'BREVO_INVALID_FROM');
    }
    this.sender = parsed;
  }

  public async send(message: MailMessage): Promise<void> {
    const response = await this.fetchFn(BREVO_SEND_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': this.config.apiKey,
      },
      body: JSON.stringify({
        sender: this.sender,
        to: [{ email: message.to }],
        subject: message.subject,
        textContent: message.text,
        htmlContent: message.html,
      }),
      signal: AbortSignal.timeout(HTTP_MAIL_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new MailProviderError(
        'Gửi email qua Brevo API thất bại',
        'BREVO_HTTP_ERROR',
        response.status,
      );
    }
  }
}

type AccessTokenProvider = Pick<OAuth2Client, 'getAccessToken'>;
type RawMimeBuilder = {
  sendMail(options: Record<string, unknown>): Promise<{ message: Buffer }>;
};

/** Gửi email trực tiếp qua Gmail REST API (HTTPS cổng 443, giữ nguyên SPF/DKIM của Gmail). */
export class GmailApiMailSender implements MailSender {
  public readonly enabled = true;
  private readonly oauthClient: AccessTokenProvider;
  private readonly fetchFn: typeof fetch;
  private readonly mimeBuilder: RawMimeBuilder;

  constructor(
    config: GmailApiConfig,
    private readonly from: string | null,
    options?: {
      oauthClient?: AccessTokenProvider;
      fetchFn?: typeof fetch;
      mimeBuilder?: RawMimeBuilder;
    },
  ) {
    if (options?.oauthClient) {
      this.oauthClient = options.oauthClient;
    } else {
      const client = new OAuth2Client(config.clientId, config.clientSecret);
      client.setCredentials({ refresh_token: config.refreshToken });
      this.oauthClient = client;
    }
    this.fetchFn = options?.fetchFn ?? fetch;
    this.mimeBuilder =
      options?.mimeBuilder ??
      (nodemailer.createTransport({
        streamTransport: true,
        buffer: true,
        newline: 'unix',
      }) as unknown as RawMimeBuilder);
  }

  public async send(message: MailMessage): Promise<void> {
    let token: string | null | undefined;
    try {
      const tokenResponse = await this.oauthClient.getAccessToken();
      token = tokenResponse?.token;
    } catch (err) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
          ? err.status
          : undefined;
      throw new MailProviderError(
        'Không lấy được access token Gmail API',
        'GMAIL_TOKEN_ERROR',
        status,
      );
    }
    if (!token) {
      throw new MailProviderError('Không lấy được access token Gmail API', 'GMAIL_TOKEN_ERROR');
    }

    const mimeResult = await this.mimeBuilder.sendMail({
      ...(this.from ? { from: this.from } : {}),
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    const raw = mimeResult.message.toString('base64url');

    const response = await this.fetchFn(GMAIL_SEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(HTTP_MAIL_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new MailProviderError(
        'Gửi email qua Gmail API thất bại',
        'GMAIL_HTTP_ERROR',
        response.status,
      );
    }
  }
}

/** Thử lần lượt các kênh đã cấu hình; khi kênh chính lỗi sẽ tự chuyển sang kênh dự phòng. */
export class FallbackMailSender implements MailSender {
  public readonly enabled = true;

  constructor(private readonly senders: readonly MailSender[]) {
    if (senders.length === 0) {
      throw new Error('FallbackMailSender cần ít nhất 1 kênh gửi');
    }
  }

  public async send(message: MailMessage): Promise<void> {
    for (const [index, sender] of this.senders.entries()) {
      try {
        await sender.send(message);
        return;
      } catch (err) {
        if (index === this.senders.length - 1) {
          throw err;
        }
        console.warn(
          `[mail] Kênh gửi chính lỗi (${describeMailError(err)}), chuyển sang kênh dự phòng.`,
        );
      }
    }
  }
}

export function createMailSender(config: EmailAuthConfig = env.emailAuth): MailSender {
  if (!config.enabled) {
    return new DisabledMailSender();
  }

  const buildGmail = (): MailSender | null =>
    config.gmailApi ? new GmailApiMailSender(config.gmailApi, config.from) : null;
  const buildBrevo = (): MailSender | null =>
    config.brevo && config.from ? new BrevoMailSender(config.brevo, config.from) : null;
  const buildSmtp = (): MailSender | null =>
    config.smtp && config.from ? new SmtpMailSender(config.smtp, config.from) : null;

  if (config.transport === 'gmail-api') {
    return buildGmail() ?? new DisabledMailSender();
  }
  if (config.transport === 'brevo') {
    return buildBrevo() ?? new DisabledMailSender();
  }
  if (config.transport === 'smtp') {
    return buildSmtp() ?? new DisabledMailSender();
  }

  const candidates = [buildGmail(), buildBrevo(), buildSmtp()].filter(
    (sender): sender is MailSender => sender !== null,
  );
  const firstCandidate = candidates[0];
  if (!firstCandidate) {
    return new DisabledMailSender();
  }
  if (candidates.length === 1) {
    return firstCandidate;
  }
  return new FallbackMailSender(candidates);
}

/**
 * Mô tả lỗi gửi mail an toàn để ghi log: chỉ lấy tên lỗi, mã lỗi và mã phản hồi HTTP/SMTP.
 * Không ghi `message`, `response` hay cấu hình vì có thể chứa địa chỉ nhận, token trong nội dung hoặc thông tin đăng nhập.
 */
export function describeMailError(err: unknown): string {
  if (typeof err !== 'object' || err === null) {
    return 'UnknownError';
  }
  const e = err as {
    name?: unknown;
    code?: unknown;
    responseCode?: unknown;
    command?: unknown;
    cause?: unknown;
  };
  const parts = [typeof e.name === 'string' ? e.name : 'Error'];
  const causeCode =
    typeof e.cause === 'object' && e.cause !== null
      ? (e.cause as { code?: unknown }).code
      : undefined;
  const rawCode = typeof e.code === 'string' ? e.code : causeCode;
  if (typeof rawCode === 'string' && /^[A-Z0-9_]{1,40}$/.test(rawCode)) parts.push(rawCode);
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
