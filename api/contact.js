// Contact endpoint for Weteringschans Offices (Vercel Function).
// Replaces contact-handler.php: same fields, honeypot and redirects, but mail
// goes out via the Resend API and the form token is a stateless HMAC instead
// of a PHP session.
//
// Env: RESEND_API_KEY (set by the Vercel Marketplace Resend integration),
//      MAIL_FROM (an address on a domain verified in Resend),
//      CONTACT_TO (default info@weteringschansoffices.nl), FORM_SECRET.
const crypto = require('crypto');

const TO = process.env.CONTACT_TO || 'info@weteringschansoffices.nl';
const FROM = process.env.MAIL_FROM || 'Weteringschans Offices <website@weteringschansoffices.nl>';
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

async function sendMail({ subject, text, replyTo }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [TO], reply_to: replyTo, subject, text }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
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

  if (!process.env.RESEND_API_KEY) {
    console.error('contact: RESEND_API_KEY not configured');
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
