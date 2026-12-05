/**
 * A scroll-scrubbed film made of still frames (see scripts/build-hero-film.mjs for the why and the
 * file format). The pack is streamed: frames become usable in order as their bytes arrive, so the
 * opening shots can be scrubbed before the whole pack is in.
 *
 * Only compressed frames are kept (about 4.5 MB, 2 MB on phones). Each frame is decoded off the main
 * thread when needed and a few decoded frames are cached around the current one; decoding all 191
 * up front would hold 700 MB of pixels.
 */
const HEADER = 20;
const CACHE_SIZE = 12;

export class FrameFilm {
  constructor(url) {
    this.url = url;
    this.count = 0;
    this.width = 0;
    this.height = 0;
    this.fps = 12;
    this.ends = [];
    this.data = null;
    this.dataStart = 0;
    this.received = 0;
    this.available = 0; // frames whose bytes have fully arrived
    this.cache = new Map();
    this.pending = new Map();
    this.onProgress = null;
    this.closed = false;
  }

  /** Streams the pack. Resolves when every frame has arrived; rejects on a network or format error. */
  async load(signal) {
    const res = await fetch(this.url, { signal });
    if (!res.ok || !res.body) throw new Error(`frame pack: HTTP ${res.status}`);
    const reader = res.body.getReader();
    let head = new Uint8Array(0); // bytes before the full header is known

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (this.closed) {
        reader.cancel().catch(() => {});
        return;
      }
      if (!this.data) {
        head = concat(head, value);
        if (!this.readHeader(head)) continue;
        this.data = new Uint8Array(this.ends[this.count - 1]);
        const body = head.subarray(this.dataStart);
        this.data.set(body.subarray(0, this.data.length));
        this.received = Math.min(body.length, this.data.length);
        head = null;
      } else {
        const n = Math.min(value.length, this.data.length - this.received);
        this.data.set(value.subarray(0, n), this.received);
        this.received += n;
      }
      let available = this.available;
      while (available < this.count && this.ends[available] <= this.received) available += 1;
      if (available !== this.available) {
        this.available = available;
        this.onProgress?.(available);
      }
    }
    if (!this.data || this.available < this.count) throw new Error('frame pack: truncated');
  }

  readHeader(bytes) {
    if (bytes.length < HEADER) return false;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (magic !== 'HFM1') throw new Error('frame pack: bad format');
    const count = view.getUint32(4, true);
    if (count < 1 || count > 5000) throw new Error('frame pack: bad frame count');
    if (bytes.length < HEADER + count * 4) return false;
    this.count = count;
    this.width = view.getUint32(8, true);
    this.height = view.getUint32(12, true);
    this.fps = view.getUint32(16, true) / 1000;
    let end = 0;
    for (let i = 0; i < count; i += 1) {
      end += view.getUint32(HEADER + i * 4, true);
      this.ends.push(end);
    }
    this.dataStart = HEADER + count * 4;
    return true;
  }

  /** The decoded frame i (ImageBitmap or HTMLImageElement), or null if its bytes are not here yet. */
  frame(i) {
    if (i < 0 || i >= this.available || this.closed) return Promise.resolve(null);
    const hit = this.cache.get(i);
    if (hit) {
      this.cache.delete(i); // refresh its place in the LRU order
      this.cache.set(i, hit);
      return Promise.resolve(hit);
    }
    if (this.pending.has(i)) return this.pending.get(i);
    const start = i === 0 ? 0 : this.ends[i - 1];
    const blob = new Blob([this.data.subarray(start, this.ends[i])], { type: 'image/webp' });
    const job = decode(blob)
      .then((image) => {
        this.pending.delete(i);
        if (this.closed) {
          image.close?.();
          return null;
        }
        this.cache.set(i, image);
        while (this.cache.size > CACHE_SIZE) {
          const [oldest, img] = this.cache.entries().next().value;
          this.cache.delete(oldest);
          img.close?.();
        }
        return image;
      })
      .catch(() => {
        this.pending.delete(i);
        return null;
      });
    this.pending.set(i, job);
    return job;
  }

  close() {
    this.closed = true;
    this.cache.forEach((img) => img.close?.());
    this.cache.clear();
    this.data = null;
  }
}

function concat(a, b) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}

async function decode(blob) {
  if (typeof createImageBitmap === 'function') return createImageBitmap(blob);
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Draws the frame nearest to a requested position on a canvas, one decode at a time: while a frame
 * is being decoded, newer requests just move the target, and the newest one is drawn next. Frames
 * just ahead in the direction of travel are decoded in the background.
 */
export function createScrubber(canvas, film) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let fraction = 0;
  let drawn = -1;
  let busy = false;
  let direction = 1;

  const target = () => (film.count ? Math.min(Math.round(fraction * (film.count - 1)), film.available - 1) : -1);

  const pump = async () => {
    if (busy || !ctx) return;
    busy = true;
    try {
      for (let guard = 0; guard < 8; guard += 1) {
        const i = target();
        if (i < 0 || i === drawn) break;
        const image = await film.frame(i);
        if (!image) break;
        if (canvas.width !== film.width) {
          canvas.width = film.width;
          canvas.height = film.height;
        }
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        drawn = i;
        canvas.dataset.frame = String(i); // read by the end-to-end tests
      }
    } finally {
      busy = false;
    }
    for (let k = 1; k <= 3; k += 1) film.frame(drawn + k * direction);
  };

  return {
    /** fraction 0..1 of the film */
    seek(f) {
      const next = Math.min(1, Math.max(0, f));
      if (next !== fraction) direction = next > fraction ? 1 : -1;
      fraction = next;
      pump();
    },
    refresh: pump,
    get drawnFrame() {
      return drawn;
    }
  };
}
