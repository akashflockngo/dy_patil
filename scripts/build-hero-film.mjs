// Builds the hero film's scroll-scrubbed frame packs from the source video.
//
//   FFMPEG=/path/to/ffmpeg node scripts/build-hero-film.mjs [source.mp4]
//
// Why frames and not a <video>: a video scrubbed by setting currentTime goes through the browser's
// hardware decoder, which shares the GPU process with WebGL. On the first pass seeks then stalled for
// 0.7-3 s at random (measured in Chrome on Windows), however the file was encoded. Pre-encoded WebP
// frames are decoded off the main thread with createImageBitmap and drawn on a canvas: no decoder
// state, no seeks, the same cost every frame, forwards or backwards.
//
// Output, one file per size, served as a single request and parsed while it streams in:
//   "HFM1" | u32 count | u32 width | u32 height | u32 fps*1000 | u32 byteLength x count | WebP x count
// Run only when the source film changes; the packs are committed under public/media/video/.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const source = resolve(process.argv[2] || 'assets-source/video/hero-full.mp4');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const CLIP_SECONDS = 15.9; // the opening six shots, ending on a cut
const FPS = 12;
const SIZES = [
  { name: 'lg', width: 1280, height: 720, quality: 60 },
  { name: 'sm', width: 640, height: 360, quality: 55 },
  // portrait phones only ever show the centre of the frame (object-fit: cover), so they get just that
  // slice at full height: sharper than scaling up the small pack, and smaller than the large one
  { name: 'pt', width: 405, height: 720, quality: 62, crop: 'crop=ih*9/16:ih' }
];

for (const size of SIZES) {
  const dir = mkdtempSync(join(tmpdir(), 'hero-film-'));
  try {
    execFileSync(ffmpeg, [
      '-v', 'error', '-y', '-i', source, '-t', String(CLIP_SECONDS),
      '-vf', [`fps=${FPS}`, size.crop, `scale=${size.width}:${size.height}:flags=lanczos`].filter(Boolean).join(','),
      '-c:v', 'libwebp', '-quality', String(size.quality), '-compression_level', '6',
      join(dir, 'f%04d.webp')
    ]);
    const frames = readdirSync(dir).filter((f) => f.endsWith('.webp')).sort().map((f) => readFileSync(join(dir, f)));
    const header = Buffer.alloc(20 + frames.length * 4);
    header.write('HFM1', 0, 'ascii');
    header.writeUInt32LE(frames.length, 4);
    header.writeUInt32LE(size.width, 8);
    header.writeUInt32LE(size.height, 12);
    header.writeUInt32LE(FPS * 1000, 16);
    frames.forEach((f, i) => header.writeUInt32LE(f.length, 20 + i * 4));
    const out = resolve(`public/media/video/hero-film-${size.name}.bin`);
    const pack = Buffer.concat([header, ...frames]);
    writeFileSync(out, pack);
    console.log(`${out}: ${frames.length} frames, ${(pack.length / 1048576).toFixed(2)} MB`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
