export class HttpError extends Error {
  constructor(message, status, payload = null) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.payload = payload;
  }
}

export function assertSafeEndpoint(url, isProd = import.meta.env?.PROD) {
  if (!url || typeof url !== 'string') {
    throw new Error('Invalid API endpoint URL');
  }
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;

  const parsed = new URL(trimmed);
  if (isProd && parsed.protocol !== 'https:') {
    throw new Error('Production API endpoint must use HTTPS');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Unsupported API URL protocol');
  }
  return trimmed;
}

export async function postJson(url, body, { signal, timeoutMs = 10000 } = {}) {
  const safeUrl = assertSafeEndpoint(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const combinedSignal = signal
    ? AbortSignal.any?.([signal, controller.signal]) || controller.signal
    : controller.signal;

  try {
    const response = await fetch(safeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: combinedSignal
    });

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    if (!response.ok) {
      throw new HttpError(`Request failed with status ${response.status}`, response.status, data);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}
