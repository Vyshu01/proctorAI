import nodemailer from "nodemailer";
import { maskEmail, maskPhone, type OtpChannel } from "./otp.js";

export type DeliveryMode = "sent" | "dev-log";

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && (process.env.SMTP_FROM || process.env.SMTP_USER));
}

// Gmail only delivers mail from the signed-in mailbox. The visible name can be ProctorAI;
// the address in the angle brackets must stay that mailbox or Gmail rewrites it.
function mailFrom(): string {
  const raw = (process.env.SMTP_FROM || process.env.SMTP_USER || "").trim();
  const embedded = raw.match(/<([^>]+)>/)?.[1]?.trim();
  const mailbox = (embedded || raw).includes("@") ? (embedded || raw) : (process.env.SMTP_USER || "").trim();
  return mailbox ? `ProctorAI <${mailbox}>` : "ProctorAI";
}

function twilioConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER
  );
}

function fast2SmsConfigured(): boolean {
  return Boolean(process.env.FAST2SMS_API_KEY);
}

export function deliveryAvailable(channel: OtpChannel): boolean {
  return channel === "email" ? smtpConfigured() : twilioConfigured() || fast2SmsConfigured();
}

function mailTransport() {
  const port = Number(process.env.SMTP_PORT || 587);
  // Local antivirus and campus proxies often replace Gmail's certificate.
  // Keep strict verification in production unless this flag is explicitly false.
  const relaxTls =
    process.env.SMTP_TLS_REJECT_UNAUTHORIZED === "false" ||
    (process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== "true" && process.env.NODE_ENV !== "production");
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" }
      : undefined,
    tls: relaxTls ? { rejectUnauthorized: false } : undefined,
  });
}

function explainMailError(error: { response?: string; message?: string }): Error {
  const detail = `${error.response || ""} ${error.message || ""}`;
  if (/535|BadCredentials|Username and Password not accepted/i.test(detail)) {
    return new Error("Email was not sent. Gmail rejected the password in server/.env. Use a Google App Password, not your normal Gmail password.");
  }
  if (/self-signed|unable to verify|certificate/i.test(detail)) {
    return new Error("Email could not be sent because this network replaced Gmail's security certificate. Restart the backend, or turn off HTTPS scanning in your antivirus.");
  }
  return error instanceof Error ? error : new Error("Email was not sent.");
}

async function sendEmail(to: string, code: string): Promise<void> {
  await mailTransport().sendMail({
    from: mailFrom(),
    to,
    subject: "Your ProctorAI verification code",
    text: `Your ProctorAI email verification code is ${code}. It expires in 10 minutes. If you did not create an account, ignore this message.`,
  }).catch((error: { response?: string; message?: string }) => {
    throw explainMailError(error);
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  if (!smtpConfigured()) {
    throw new Error("Email delivery is not configured. Add SMTP settings in server/.env before password reset can send a link.");
  }
  await mailTransport().sendMail({
    from: mailFrom(),
    to,
    subject: "Reset your ProctorAI password",
    text: `A password reset was requested for your ProctorAI account. Open this link within 30 minutes:\n\n${resetUrl}\n\nIf you did not request this, ignore this email. Your password will stay the same.`,
  }).catch((error: { response?: string; message?: string }) => {
    throw explainMailError(error);
  });
}

async function sendFast2Sms(to: string, code: string): Promise<void> {
  const digits = to.replace(/\D/g, "");
  const mobile = digits.length > 10 ? digits.slice(-10) : digits;
  const key = process.env.FAST2SMS_API_KEY as string;
  const otpId = process.env.FAST2SMS_OTP_ID;
  const response = otpId
    ? await fetch("https://www.fast2sms.com/dev/otp/send", {
        method: "POST",
        headers: { Authorization: key, "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile,
          otp_id: otpId,
          otp: code,
          otp_length: 6,
          otp_expiry: 10,
        }),
      })
    : await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: { Authorization: key, "Content-Type": "application/json" },
        body: JSON.stringify({
          // Quick SMS does not need the Fast2SMS "OTP Message" website check.
          route: "q",
          message: `Your ProctorAI verification code is ${code}. It expires in 10 minutes.`,
          language: "english",
          flash: 0,
          numbers: mobile,
        }),
      });

  const payload = (await response.json().catch(() => ({}))) as { return?: boolean; message?: string | string[] };
  const providerMessage = Array.isArray(payload.message) ? payload.message.join(", ") : payload.message;
  if (!response.ok || payload.return === false) {
    const text = providerMessage || "";
    if (/auth|authorization|invalid key|invalid authentication/i.test(text)) {
      throw new Error("SMS was not sent. The Fast2SMS key in server/.env was rejected, so the account was not activated.");
    }
    throw new Error(text || "The SMS provider rejected the verification message.");
  }
}

async function sendSms(to: string, code: string): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID as string;
  const token = process.env.TWILIO_AUTH_TOKEN as string;
  const from = process.env.TWILIO_FROM_NUMBER as string;
  const body = new URLSearchParams({
    To: to,
    From: from,
    Body: `Your ProctorAI mobile verification code is ${code}. It expires in 10 minutes.`,
  });

  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    throw new Error(`SMS provider rejected the message (${response.status})`);
  }
}

function unavailable(channel: OtpChannel, destination: string, code: string): DeliveryMode {
  if (process.env.OTP_DEV_LOG === "true") {
    const label = channel === "email" ? maskEmail(destination) : maskPhone(destination);
    console.log(`[otp] ${channel} code for ${label}: ${code}`);
    return "dev-log";
  }

  throw new Error(
    channel === "email"
      ? "Email delivery is not configured. Add a free Gmail SMTP app password to server/.env (SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM)."
      : "SMS delivery is not configured. Add a free Fast2SMS API key (FAST2SMS_API_KEY) or Twilio credentials to server/.env."
  );
}

/**
 * Sends the code to the student's inbox or phone.
 * The code is never included in the HTTP response.
 * A terminal print is used only when OTP_DEV_LOG=true.
 */
export async function deliverOtp(channel: OtpChannel, destination: string, code: string): Promise<DeliveryMode> {
  if (channel === "email") {
    if (!smtpConfigured()) return unavailable(channel, destination, code);
    await sendEmail(destination, code);
    return "sent";
  }

  if (fast2SmsConfigured()) {
    await sendFast2Sms(destination, code);
    return "sent";
  }
  if (twilioConfigured()) {
    await sendSms(destination, code);
    return "sent";
  }
  return unavailable(channel, destination, code);
}
