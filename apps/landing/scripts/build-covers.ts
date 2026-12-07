// Renders one cover per blog post to public/blog/covers/<slug>.jpg
// (1200 × 630, the size social sites expect) and a lighter <slug>.webp
// for the blog cards. The blog index shows it on
// each card, and the post's share tags and structured data point to it.
//
//   bun run build:covers            render covers that are missing or stale
//   bun run build:covers --all      render every cover again
//   bun run build:covers --check    fail if a cover is missing or stale
//
// Covers are committed, so the deploy does not need a browser. A small
// manifest records the text each cover was rendered from; the build runs
// --check, so a new or retitled post cannot ship with the wrong image.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { POSTS } from '../src/lib/blog';

const ROOT = resolve(import.meta.dir, '../../..');
const LANDING = resolve(import.meta.dir, '..');
const OUT = join(LANDING, 'public/blog/covers');
const MANIFEST = join(LANDING, 'scripts/covers-manifest.json');
// Bump to re-render every cover after a design change.
const DESIGN_VERSION = 4;

const args = new Set(process.argv.slice(2));
const manifest: Record<string, string> = existsSync(MANIFEST)
  ? JSON.parse(readFileSync(MANIFEST, 'utf8'))
  : {};

const key = (p: (typeof POSTS)[number]['meta']) =>
  JSON.stringify([DESIGN_VERSION, p.coverTitle ?? p.title]);

const stale = POSTS.filter(
  ({ meta }) =>
    args.has('--all') ||
    manifest[meta.slug] !== key(meta) ||
    !existsSync(join(OUT, `${meta.slug}.jpg`)) ||
    !existsSync(join(OUT, `${meta.slug}.webp`))
);

if (args.has('--check')) {
  if (stale.length) {
    console.error(
      `covers: ${stale.length} missing or stale (${stale.map((p) => p.meta.slug).join(', ')}). Run: bun run build:covers`
    );
    process.exit(1);
  }
  console.log(`covers: ${POSTS.length} up to date`);
  process.exit(0);
}

if (!stale.length) {
  console.log(`covers: ${POSTS.length} up to date`);
  process.exit(0);
}

const require = createRequire(join(ROOT, 'apps/start/package.json'));
const { chromium } =
  require('@playwright/test') as typeof import('@playwright/test');

const font = (path: string) =>
  readFileSync(join(LANDING, 'node_modules/geist/dist/fonts', path)).toString(
    'base64'
  );
const fonts = `@font-face{font-family:Geist;src:url(data:font/woff2;base64,${font('geist-sans/Geist-Variable.woff2')}) format("woff2");font-weight:100 900}
@font-face{font-family:"Geist Mono";src:url(data:font/woff2;base64,${font('geist-mono/GeistMono-Variable.woff2')}) format("woff2");font-weight:100 900}`;

const markSvg = readFileSync(join(LANDING, 'public/mark.svg'), 'utf8');
const sized = (size: number, extra = '') =>
  markSvg.replace(
    /<svg([^>]*)>/,
    (_m, attrs: string) =>
      `<svg${attrs.replace(/\s(width|height)="[^"]*"/g, '')} width="${size}" height="${size}"${extra}>`
  );

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Title size steps down with length, so every title fits in four lines. */
function titleSize(title: string): number {
  if (title.length <= 24) {
    return 96;
  }
  if (title.length <= 34) {
    return 86;
  }
  return 76;
}

const cover = (meta: (typeof POSTS)[number]['meta']) => `<!doctype html>
<html><head><style>${fonts}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#0D0D10;font-family:Geist;overflow:hidden;position:relative;color:#F9FAFE}
.glow{position:absolute;right:-200px;bottom:-300px;width:900px;height:900px;background:radial-gradient(closest-side,rgba(255,106,77,.15),rgba(255,61,110,.045) 55%,transparent)}
.mark{position:absolute;right:-90px;bottom:-230px;opacity:.9}
.brand{position:absolute;left:72px;top:56px;display:flex;align-items:center;gap:12px;font-size:26px;font-weight:640;letter-spacing:-.035em}
h1{position:absolute;left:72px;top:168px;width:820px;font-size:${titleSize(meta.coverTitle ?? meta.title)}px;line-height:.98;font-weight:700;letter-spacing:-.045em;text-wrap:balance}
</style></head><body>
<div class="glow"></div>
<div class="mark">${sized(560, ' style="overflow:visible"')}</div>
<div class="brand">${sized(40)}FlarePanel</div>
<h1>${esc(meta.coverTitle ?? meta.title)}</h1>
</body></html>`;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
for (const { meta } of stale) {
  await page.setContent(cover(meta));
  await page.evaluate(() => document.fonts.ready);
  // Shrink the title a step at a time if it still runs into the footer.
  await page.evaluate(() => {
    const h1 = document.querySelector('h1') as HTMLElement;
    let size = Number.parseFloat(getComputedStyle(h1).fontSize);
    while (h1.getBoundingClientRect().bottom > 566 && size > 36) {
      size -= 2;
      h1.style.fontSize = `${size}px`;
    }
  });
  const jpg = join(OUT, `${meta.slug}.jpg`);
  await page.screenshot({
    path: jpg,
    type: 'jpeg',
    quality: 90,
    clip: { x: 0, y: 0, width: 1200, height: 630 },
  });
  // cwebp ships with Homebrew's webp package.
  execFileSync('cwebp', [
    '-quiet',
    '-q',
    '80',
    jpg,
    '-o',
    join(OUT, `${meta.slug}.webp`),
  ]);
  manifest[meta.slug] = key(meta);
}
await browser.close();

const live = new Set(POSTS.map((p) => p.meta.slug));
for (const slug of Object.keys(manifest)) {
  if (!live.has(slug)) {
    delete manifest[slug];
  }
}
writeFileSync(
  MANIFEST,
  `${JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2)}\n`
);
console.log(`covers: rendered ${stale.length}, ${POSTS.length} total`);
