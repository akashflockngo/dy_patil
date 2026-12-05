// POST /api/enquiry — Vercel serverless function.
// Env (server-side only, set in the Vercel dashboard): SHEETS_WEBHOOK_URL, SHEETS_WEBHOOK_SECRET.
import { forwardToSheet, parseEnquiry, rateLimited } from '../server/enquiry.js';

const MAX_BODY = 8 * 1024;

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY) throw Object.assign(new Error('too large'), { status: 413 });
  }
  return raw ? JSON.parse(raw) : null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (!String(req.headers['content-type'] || '').includes('application/json')) {
    return res.status(415).json({ ok: false, error: 'Expected JSON' });
  }
  if (Number(req.headers['content-length'] || 0) > MAX_BODY) return res.status(413).json({ ok: false, error: 'Too large' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress;
  if (rateLimited(ip)) return res.status(429).json({ ok: false, error: 'Too many enquiries. Please call +91 844 8444 230.' });

  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return res.status(e.status || 400).json({ ok: false, error: 'Invalid request' });
  }

  const parsed = parseEnquiry(body);
  if (!parsed.ok) return res.status(parsed.status).json({ ok: false, error: parsed.error, field: parsed.field });
  if (parsed.spam) return res.status(200).json({ ok: true });

  try {
    await forwardToSheet(parsed.data, {
      url: process.env.SHEETS_WEBHOOK_URL,
      secret: process.env.SHEETS_WEBHOOK_SECRET
    });
    return res.status(200).json({ ok: true });
  } catch (e) {
    // Logged for the site owner in the Vercel function logs; no personal data or secret is logged.
    console.error('enquiry forward failed:', e.message);
    return res.status(502).json({ ok: false, error: 'Could not save your enquiry. Please call +91 844 8444 230.' });
  }
}
