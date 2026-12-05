import { forwardToSheet, parseEnquiry, rateLimited, MIN_FILL_MS } from '../enquiry.js';
import handler from '../../api/enquiry.js';

const NOW = 1_800_000_000_000;
const valid = (over = {}) => ({
  name: 'Riya Deshmukh',
  email: 'Riya@Example.com',
  phone: '9822012345',
  school: 'arch',
  program: 'B.Arch',
  city: 'Pune',
  consent: true,
  website: '',
  startedAt: NOW - MIN_FILL_MS - 1000,
  ...over
});

describe('parseEnquiry', () => {
  it('accepts and normalises a valid enquiry', () => {
    const r = parseEnquiry(valid(), NOW);
    expect(r.ok).toBe(true);
    expect(r.spam).toBeUndefined();
    expect(r.data).toMatchObject({ email: 'riya@example.com', schoolName: 'School of Architecture', program: 'B.Arch', consent: true });
  });

  it('silently drops bots (honeypot filled or form submitted too fast)', () => {
    expect(parseEnquiry(valid({ website: 'http://spam' }), NOW)).toEqual({ ok: true, spam: true });
    expect(parseEnquiry(valid({ startedAt: NOW - 500 }), NOW)).toEqual({ ok: true, spam: true });
    expect(parseEnquiry(valid({ startedAt: undefined }), NOW)).toEqual({ ok: true, spam: true });
  });

  it('rejects invalid fields, unknown programmes and missing consent', () => {
    expect(parseEnquiry(valid({ phone: '12345' }), NOW)).toMatchObject({ ok: false, status: 422, field: 'phone' });
    expect(parseEnquiry(valid({ email: 'nope' }), NOW)).toMatchObject({ ok: false, field: 'email' });
    expect(parseEnquiry(valid({ school: 'x' }), NOW)).toMatchObject({ ok: false, field: 'school' });
    expect(parseEnquiry(valid({ program: 'MBBS' }), NOW)).toMatchObject({ ok: false, field: 'program' });
    expect(parseEnquiry(valid({ consent: false }), NOW)).toMatchObject({ ok: false, status: 422 });
    expect(parseEnquiry(null, NOW)).toMatchObject({ ok: false, status: 400 });
  });

  it('strips newlines and control characters and caps lengths', () => {
    const r = parseEnquiry(valid({ name: 'Riya\r\nBcc: x@evil.com', city: 'P'.repeat(500) }), NOW);
    expect(r.data.name).toBe('Riya Bcc: x@evil.com');
    expect(r.data.city).toHaveLength(60);
  });
});

describe('rateLimited', () => {
  it('allows 5 enquiries per IP per window, then blocks', () => {
    const ip = '203.0.113.9';
    const results = Array.from({ length: 6 }, (_, i) => rateLimited(ip, NOW + i));
    expect(results).toEqual([false, false, false, false, false, true]);
    expect(rateLimited('203.0.113.10', NOW)).toBe(false);
  });
});

describe('forwardToSheet', () => {
  const url = 'https://script.google.com/macros/s/AKfy-test_123/exec';

  it('posts the enquiry with the secret and returns the script result', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true, mail: { owner: true, student: true } })));
    const r = await forwardToSheet({ name: 'A' }, { url, secret: 's3cret', fetchImpl });
    expect(r.ok).toBe(true);
    const [calledUrl, init] = fetchImpl.mock.calls[0];
    expect(calledUrl).toBe(url);
    expect(JSON.parse(init.body)).toEqual({ secret: 's3cret', enquiry: { name: 'A' } });
  });

  it('refuses to run without config or with a non Apps Script URL', async () => {
    await expect(forwardToSheet({}, { url: '', secret: 'x' })).rejects.toThrow(/not configured/);
    await expect(forwardToSheet({}, { url: 'https://evil.example/exec', secret: 'x' })).rejects.toThrow(/Apps Script/);
  });

  it('throws when the script rejects the request or returns HTML', async () => {
    const reject = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: false, error: 'unauthorised' })));
    await expect(forwardToSheet({}, { url, secret: 'x', fetchImpl: reject })).rejects.toThrow(/unauthorised/);
    const html = vi.fn().mockResolvedValue(new Response('<html>login</html>'));
    await expect(forwardToSheet({}, { url, secret: 'x', fetchImpl: html })).rejects.toThrow(/non-JSON/);
  });
});

describe('POST /api/enquiry handler', () => {
  const call = async ({ method = 'POST', body, headers = {} } = {}) => {
    let status = 200;
    let json;
    const res = {
      setHeader: () => {},
      status(c) { status = c; return this; },
      json(o) { json = o; return this; }
    };
    await handler({ method, body, headers: { 'content-type': 'application/json', 'x-forwarded-for': `198.51.100.${Math.floor(Math.random() * 250)}`, ...headers } }, res);
    return { status, json };
  };

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('rejects other methods and non-JSON bodies', async () => {
    expect((await call({ method: 'GET' })).status).toBe(405);
    expect((await call({ headers: { 'content-type': 'text/plain' }, body: 'x' })).status).toBe(415);
  });

  it('returns 422 with the field for invalid input', async () => {
    const r = await call({ body: { ...valid({ startedAt: Date.now() - 10000 }), phone: '1' } });
    expect(r).toMatchObject({ status: 422, json: { ok: false, field: 'phone' } });
  });

  it('returns 502 with a phone fallback when storage is not configured', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('SHEETS_WEBHOOK_URL', '');
    const r = await call({ body: valid({ startedAt: Date.now() - 10000 }) });
    expect(r.status).toBe(502);
    expect(r.json.error).toMatch(/844 8444 230/);
  });

  it('forwards valid enquiries and returns ok', async () => {
    vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://script.google.com/macros/s/AKfy-test_123/exec');
    vi.stubEnv('SHEETS_WEBHOOK_SECRET', 'abc');
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ ok: true })));
    const r = await call({ body: valid({ startedAt: Date.now() - 10000 }) });
    expect(r).toEqual({ status: 200, json: { ok: true } });
    expect(spy).toHaveBeenCalledOnce();
  });
});
