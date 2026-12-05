// Server-side handling of admission enquiries. Pure functions plus one network call, so it can be
// unit-tested without a running server. Used by api/enquiry.js (Vercel serverless function).
import { PROGRAMS, SCHOOLS } from '../src/constants/programsData.js';
import { ENQUIRY_RULES } from '../src/utils/validators.js';

const LIMITS = { name: 80, email: 120, phone: 10, school: 20, program: 120, city: 60 };
export const MIN_FILL_MS = 3000; // humans take longer than this to fill the form
const RATE_WINDOW_MS = 10 * 60 * 1000;
// per IP per window, per server instance (best effort); ENQUIRY_RATE_MAX exists for local test runs
const rateMax = () => Number(process.env.ENQUIRY_RATE_MAX) || 5;
const hits = new Map();

const clean = (v, max) =>
  String(v ?? '')
    // control characters, including newlines (email header safety)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

/** Validates and normalises a submitted enquiry. Returns { ok, data } or { ok:false, status, error }. */
export function parseEnquiry(body, now = Date.now()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, status: 400, error: 'Invalid request' };

  // Bot checks: a hidden field people never see, and a minimum time on the form.
  // Bots get a fake success so they learn nothing; nothing is stored or sent.
  if (clean(body.website, 200)) return { ok: true, spam: true };
  const startedAt = Number(body.startedAt);
  if (!Number.isFinite(startedAt) || now - startedAt < MIN_FILL_MS) return { ok: true, spam: true };

  if (body.consent !== true) return { ok: false, status: 422, error: 'Consent is required' };

  const data = {};
  for (const [field, max] of Object.entries(LIMITS)) data[field] = clean(body[field], max);
  data.email = data.email.toLowerCase();

  for (const [field, rule] of Object.entries(ENQUIRY_RULES)) {
    const result = rule(data[field]);
    if (result !== true) return { ok: false, status: 422, error: result, field };
  }
  const school = SCHOOLS.find((s) => s.id === data.school);
  if (!school) return { ok: false, status: 422, error: 'Unknown school', field: 'school' };
  if (!PROGRAMS.some((p) => p.s === school.id && p.n === data.program)) {
    return { ok: false, status: 422, error: 'Unknown programme', field: 'program' };
  }

  return {
    ok: true,
    data: { ...data, schoolName: school.name, consent: true, submittedAt: new Date(now).toISOString() }
  };
}

/** In-memory sliding-window limit. Serverless instances do not share memory, so this only slows abuse. */
export function rateLimited(ip, now = Date.now()) {
  const key = ip || 'unknown';
  const recent = (hits.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > rateMax();
}

/** Sends the enquiry to the Google Apps Script web app (sheet row + emails). */
export async function forwardToSheet(data, { url, secret, fetchImpl = fetch, timeoutMs = 15000 } = {}) {
  if (!url || !secret) throw new Error('Enquiry storage is not configured');
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) throw new Error('SHEETS_WEBHOOK_URL is not an Apps Script /exec URL');

  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret, enquiry: data }),
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs)
  });
  const text = await response.text();
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    throw new Error(`Apps Script returned a non-JSON response (status ${response.status})`);
  }
  if (!response.ok || !result.ok) throw new Error(`Apps Script rejected the enquiry: ${result.error || response.status}`);
  return result;
}
