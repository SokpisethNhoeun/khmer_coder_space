import { createTransport } from "nodemailer";
import type { Transporter } from "nodemailer";
import { getEnv, isSmtpConfigured, shouldPrintMail } from "./env";

let transporter: Transporter | null = null;

/** Remove CR/LF so header values can't inject extra headers. */
function oneLine(v: string): string {
  return v.replace(/[\r\n]+/g, " ").trim();
}

function getTransporter(): Transporter {
  if (transporter) return transporter;
  const env = getEnv();
  transporter = createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: true,
    auth: { user: env.SMTP_USER, pass: env.SMTP_APP_PASSWORD },
  });
  return transporter;
}

/** Gmail SMTP (smtp.gmail.com:465 secure). From "<fromName>" <SMTP_USER>. If shouldPrintMail() → print instead. Never log credentials. */
export async function sendMail(to: string, subject: string, text: string, html: string, fromName: string): Promise<void> {
  const cleanTo = oneLine(to);
  const cleanSubject = oneLine(subject);
  const cleanName = oneLine(fromName) || "Shop";

  if (shouldPrintMail()) {
    // Documented DEV_PRINT_OTP=true path (local debugging only): print the mail instead of sending it.
    console.info(`[mail:print] to=${cleanTo} from=${cleanName}\nsubject: ${cleanSubject}\n${text}\n[/mail:print]`);
    return;
  }

  if (!isSmtpConfigured()) {
    throw new Error("Email is not configured: set SMTP_USER and SMTP_APP_PASSWORD");
  }

  const env = getEnv();
  await getTransporter().sendMail({
    from: { name: cleanName, address: env.SMTP_USER as string },
    to: cleanTo,
    subject: cleanSubject,
    text,
    html,
  });
}
