import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every photograph on the site appears in one place only: a visitor should never meet the same picture
// twice. Data files write `${M}/…` for '/media/…'; both spellings are found here.
const PATTERN = /(?:\$\{M\}|\/media)(\/[\w\-/]+\.(?:jpe?g|png|webp|svg))/g;
// a scene's warm-up list (textures: [...]) names an image the same scene loads: that is not a second place
const WARMUP_LIST = /^\s*textures:\s*\[/;

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sourceFiles(path);
    return /\.(jsx?|css)$/.test(name) ? [path] : [];
  });
}

describe('one image, one place', () => {
  it('uses each photograph in only one place across the site', () => {
    const places = new Map();
    for (const file of sourceFiles('src')) {
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (WARMUP_LIST.test(line)) return;
          for (const [, img] of line.matchAll(PATTERN)) {
            places.set(img, [...(places.get(img) || []), `${relative('.', file)}:${i + 1}`]);
          }
        });
    }
    const repeated = [...places].filter(([, where]) => where.length > 1);
    expect(repeated, repeated.map(([img, where]) => `${img}: ${where.join(', ')}`).join('\n')).toEqual([]);
  });
});
