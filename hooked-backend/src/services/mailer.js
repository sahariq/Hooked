// Sends email through whichever provider is configured in .env, in this order:
//
//   1. Gmail (or any SMTP server)   SMTP_USER + SMTP_PASS   - no domain needed. For Gmail, SMTP_PASS is an
//                                                             "app password", not your normal password.
//   2. Resend                       RESEND_API_KEY          - needs a domain you've verified with Resend.
//   3. Nothing configured           emails are printed to the server console (development).
//
// See .env.example for the exact settings.
import nodemailer from 'nodemailer';

const env = (k) => (process.env[k] || '').trim();

function smtpConfig() {
  const user = env('SMTP_USER');
  const pass = env('SMTP_PASS').replace(/\s+/g, ''); // Google shows app passwords in groups of 4 with spaces
  if (!user || !pass) return null;
  const isGmail = /@(gmail|googlemail)\.com$/i.test(user);
  const host = env('SMTP_HOST') || (isGmail ? 'smtp.gmail.com' : '');
  if (!host) return null;
  const port = Number(env('SMTP_PORT')) || 465;
  return { host, port, secure: port === 465, auth: { user, pass } };
}

export function emailProvider() {
  if (smtpConfig()) return 'smtp';
  if (env('RESEND_API_KEY')) return 'resend';
  return null;
}

/** True when emails really leave the server (shown to customers so the site never claims an email it didn't send). */
export const emailEnabled = () => emailProvider() !== null;

function fromAddress() {
  const configured = env('EMAIL_FROM') || env('RESEND_FROM_EMAIL');
  if (emailProvider() === 'smtp') {
    // Gmail only sends as the signed-in address, so keep the display name but use that address
    const user = env('SMTP_USER');
    const name = (configured.match(/^\s*"?([^"<]+?)"?\s*</) || [])[1] || 'Hooked';
    return `${name} <${user}>`;
  }
  return configured || 'Hooked <orders@hookedcrochet.com>';
}

let transport = null;
function smtpTransport() {
  if (!transport) transport = nodemailer.createTransport({ ...smtpConfig(), connectionTimeout: 10_000, socketTimeout: 15_000 });
  return transport;
}

/**
 * Sends one email. Never throws: returns { sent: true } on success, { sent: false, error } on failure,
 * or { sent: false, mock: true } when no provider is configured.
 */
export async function sendMail({ to, subject, html, replyTo }) {
  if (!to) return { sent: false, error: 'no recipient' };
  const provider = emailProvider();

  if (!provider) {
    console.log(`\n[email:not sent - no email provider configured] To: ${to}\n  Subject: ${subject}\n`);
    return { sent: false, mock: true };
  }

  try {
    if (provider === 'smtp') {
      await smtpTransport().sendMail({ from: fromAddress(), to, subject, html, replyTo: replyTo || env('EMAIL_REPLY_TO') || undefined });
    } else {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: fromAddress(), to, subject, html, reply_to: replyTo || env('EMAIL_REPLY_TO') || undefined }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`Resend responded ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
    return { sent: true };
  } catch (err) {
    // log the reason without the password; the order itself has already been saved
    console.error(`[email] sending "${subject}" to ${to} failed:`, err.message);
    return { sent: false, error: err.message };
  }
}

/** Checks the login works without sending anything (used by `npm run email:test` and at startup). */
export async function verifyMailer() {
  const provider = emailProvider();
  if (provider !== 'smtp') return { ok: provider === 'resend', provider };
  try {
    await smtpTransport().verify();
    return { ok: true, provider };
  } catch (err) {
    return { ok: false, provider, error: err.message };
  }
}
