import nodemailer from "nodemailer";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

/** Outbound email port; swappable for tests. */
export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

/**
 * SMTP sender. When SMTP_HOST is unset it no-ops with a warning and logs the
 * message (including login links) to the server console so local dev works
 * without emailing the real team.
 */
export class SmtpEmailSender implements EmailSender {
  async send(message: EmailMessage): Promise<void> {
    const host = process.env.SMTP_HOST;
    if (!host) {
      if (process.env.NODE_ENV === "production") {
        // Never write login links / message bodies into production logs.
        console.warn(
          `[email] SMTP not configured; dropped "${message.subject}" to ${message.to}. Set SMTP_* env vars to enable email delivery.`,
        );
      } else {
        console.warn(
          `[email] SMTP not configured; would send "${message.subject}" to ${message.to}:\n${message.text}`,
        );
      }
      return;
    }

    const port = Number(process.env.SMTP_PORT ?? "587");
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.EMAIL_FROM ?? (user || "no-reply@localhost");

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass } : undefined,
    });

    await transporter.sendMail({
      from,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
  }
}
