import { assertSafeEndpoint, HttpError, postJson } from '../httpClient.js';

describe('httpClient security and error handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects non-HTTPS external URLs in production mode', () => {
    expect(() => assertSafeEndpoint('http://crm.example.com/enquiries', true)).toThrow(/HTTPS/i);
    expect(assertSafeEndpoint('https://crm.example.com/enquiries', true)).toBe('https://crm.example.com/enquiries');
    expect(assertSafeEndpoint('/api/enquiries', true)).toBe('/api/enquiries');
  });

  it('throws HttpError on non-OK HTTP responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'Invalid payload' }), { status: 422 })
    );

    await expect(postJson('https://crm.example.com/enquiries', { name: 'Test' })).rejects.toBeInstanceOf(HttpError);
  });
});
