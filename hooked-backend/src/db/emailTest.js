// Sends a test email with the settings in .env:   npm run email:test -- you@example.com
// Use it after adding your Gmail app password to check emails really arrive.
import 'dotenv/config';
import { emailProvider, verifyMailer, sendMail } from '../services/mailer.js';

const to = process.argv[2] || process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL;
const provider = emailProvider();

if (!provider) {
  console.error('No email provider is set up. Add SMTP_USER and SMTP_PASS (Gmail app password) to hooked-backend/.env - see .env.example.');
  process.exit(1);
}
if (!to) {
  console.error('Who should get the test? Run: npm run email:test -- you@example.com');
  process.exit(1);
}

const check = await verifyMailer();
if (!check.ok) {
  console.error(`Couldn't log in to ${provider === 'smtp' ? process.env.SMTP_USER : 'Resend'}: ${check.error || 'unknown error'}`);
  if (/535|Username and Password not accepted|BadCredentials/i.test(check.error || '')) {
    console.error('Gmail rejected the password. SMTP_PASS must be a 16-letter app password from https://myaccount.google.com/apppasswords, not your normal Gmail password.');
  }
  process.exit(1);
}

const result = await sendMail({
  to,
  subject: 'Hooked test email',
  html: '<div style="font-family:sans-serif;color:#3B1F33"><h2>It works!</h2><p>Your shop can send emails. Order confirmations, payment instructions and payment alerts will go out from this address.</p></div>',
});
if (result.sent) {
  console.log(`Sent a test email to ${to}. Check the inbox (and the spam folder the first time).`);
  process.exit(0);
}
console.error(`Sending failed: ${result.error}`);
process.exit(1);
