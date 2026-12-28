import { getEnvironment } from "@/lib/env";

type AuthEmail = {
  to: string;
  subject: string;
  url: string;
  action: string;
};

type TransactionalEmail = {
  to: string;
  subject: string;
  heading: string;
  body: string;
  idempotencyKey: string;
};

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

export async function sendAuthEmail({ to, subject, url, action }: AuthEmail): Promise<void> {
  if (process.env.LOOPWEAR_SEED_MODE === "true") return;
  const env = getEnvironment();
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY and EMAIL_FROM are required to send auth emails in production.");
    }
    console.info(`[Loopwear local email: ${action}] ${url}`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [to],
      subject,
      html: `<p>Gunakan tautan ini untuk ${action} akun Loopwear:</p><p><a href="${url}">${url}</a></p><p>Tautan ini memiliki masa berlaku terbatas. Jika Anda tidak meminta ini, abaikan email ini.</p>`,
    }),
  });

  if (!response.ok) {
    throw new Error(`Email provider returned status ${response.status}.`);
  }
}

export async function sendTransactionalEmail({ to, subject, heading, body, idempotencyKey }: TransactionalEmail): Promise<void> {
  if (process.env.LOOPWEAR_SEED_MODE === "true") return;
  const env = getEnvironment();
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY and EMAIL_FROM are required to send transaction emails in production.");
    console.info(`[Loopwear local transaction email] ${subject} → ${to}: ${body}`);
    return;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, html: `<main><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(body)}</p></main>` }),
  });
  if (!response.ok) throw new Error(`Email provider returned status ${response.status}.`);
}
