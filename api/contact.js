// Contact endpoint for Weteringschans Offices (Vercel Function).
// Replaces contact-handler.php: same fields, honeypot and redirects, but mail
// goes out via SMTP (nodemailer) and the form token is a stateless HMAC
// instead of a PHP session.
//
// Env: SMTP_HOST, SMTP_PORT (default 587), SMTP_SECURE ("true" for 465),
//      SMTP_USER, SMTP_PASS, MAIL_FROM (default = SMTP_USER),
//      CONTACT_TO (default info@weteringschansoffices.nl), FORM_SECRET.
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const TO = process.env.CONTACT_TO || 'info@weteringschansoffices.nl';
const MIN_AGE_MS = 3 * 1000; // faster than this is a bot
const MAX_AGE_MS = 2 * 60 * 60 * 1000; // token expires after 2 hours

const clean = (v) => String(v ?? '').replace(/<[^>]*>/g, '').trim();
const sign = (ts) => crypto.createHmac('sha256', process.env.FORM_SECRET || '').update(String(ts)).digest('hex');

function validToken(token) {
  const [ts, mac] = String(token || '').split('.');
  if (!process.env.FORM_SECRET || !ts || !mac) return false;
  const expected = Buffer.from(sign(ts));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return false;
  const age = Date.now() - Number(ts);
  return age >= MIN_AGE_MS && age <= MAX_AGE_MS;
}

function mailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

async function sendMail({ subject, text, replyTo }) {
  const port = Number(process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transport.sendMail({
    from: `Weteringschans Offices <${process.env.MAIL_FROM || process.env.SMTP_USER}>`,
    to: TO,
    replyTo,
    subject,
    text,
  });
}

module.exports = async (req, res) => {
  if (req.method === 'GET' && req.query.token !== undefined) {
    const ts = Date.now();
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ token: `${ts}.${sign(ts)}` });
  }
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');

  const b = req.body || {};
  const lang = b.lang === 'en' ? 'en' : 'nl';
  const back = (status) => res.redirect(303, `/${lang === 'en' ? 'en-contact' : 'contact'}/?interest=${status}#interest`);

  // Honeypot spam check: pretend success.
  if (b.website) return back('sent');
  if (!validToken(b.csrf_token)) return res.status(403).send('Invalid form token. Please reload the page and try again.');

  const name = clean(b.name);
  const email = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(String(b.email || '').trim()) ? String(b.email).trim() : '';
  if (!name || !email || !b.consent) return res.status(400).send('Please complete the required fields and consent.');

  const text = [
    `Naam: ${name}`,
    `Bedrijf: ${clean(b.company)}`,
    `E-mail: ${email}`,
    `Telefoon: ${clean(b.phone)}`,
    `Interesse: ${clean(b.office)}`,
    `Startdatum: ${clean(b.start_date)}`,
    `Taal: ${lang}`,
    '',
    'Bericht:',
    clean(b.message),
  ].join('\n');

  if (!mailConfigured()) {
    console.error('contact: SMTP not configured');
    return back('error');
  }
  try {
    await sendMail({ subject: 'Weteringschans Offices — nieuwe interesse', text, replyTo: `${name.replace(/["\r\n]/g, '')} <${email}>` });
    return back('sent');
  } catch (e) {
    console.error('contact: send failed', e && e.message);
    return back('error');
  }
};
