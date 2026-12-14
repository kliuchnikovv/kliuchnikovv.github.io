import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeAll } from 'vitest';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = (p: string) => fileURLToPath(new URL(`../dist/${p}`, import.meta.url));
const read = (p: string) => readFileSync(dist(p), 'utf8');

beforeAll(() => {
  // Build as the real deploy does: production mode. Vitest sets NODE_ENV=test
  // in this process; without overriding it the child build would run non-prod
  // and keep drafts, which is exactly what this test must catch.
  // Build in a clean, production-like env — the way CI runs it. Vitest's own
  // process env carries vite/vitest vars that flip the build out of production
  // (keeping drafts), so we pass only what `npm run build` needs.
  execSync('npm run build', {
    cwd: root,
    stdio: 'inherit',
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      NODE_ENV: 'production',
    },
  });
}, 180000);

describe('production build output', () => {
  it('lists the published posts and excludes the draft', () => {
    const html = read('posts/index.html');
    expect(html).toContain('A smart-home hub on three ESP32 chips, UART between them');
    expect(html).toContain('Three chips, and the ideas I dropped first');
    expect(html).not.toContain('Hello, world');
  });

  it('emits full-content RSS, newest first, without the draft', () => {
    const xml = read('rss.xml');
    expect(xml).toContain('<content:encoded>');
    const newerIdx = xml.indexOf('Three chips, and the ideas I dropped first');
    const olderIdx = xml.indexOf('A smart-home hub on three ESP32 chips, UART between them');
    expect(newerIdx).toBeGreaterThan(-1);
    expect(olderIdx).toBeGreaterThan(newerIdx);
    expect(xml).not.toContain('Hello, world');
  });

  it('moves the resume to /about', () => {
    const html = read('about/index.html');
    expect(html).toContain('Playneta');
  });

  it('lists every project from the collection on /projects', () => {
    const html = read('projects/index.html');
    for (const name of ['engi', 'nomi', 'keystone', 'dnd']) {
      expect(html, `project ${name} listed`).toContain(`>${name}<`);
    }
  });

  it('sources /about projects from the collection (links to project pages)', () => {
    const html = read('about/index.html');
    expect(html).toContain('href="/projects/engi/"');
    expect(html).toContain('href="/projects/dnd/"');
  });

  it('does not generate a page for the draft post', () => {
    expect(() => read('posts/hello-world/index.html')).toThrow();
  });

  it('serves the favicon referenced by every page', () => {
    // Head.astro links /favicon.svg; the asset must exist, or every page 404s it.
    const svg = read('favicon.svg');
    expect(svg).toContain('<svg');
  });
});
