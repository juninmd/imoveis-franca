/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

const client = path.resolve(import.meta.dirname, '..');
const read = (file: string) => readFileSync(path.join(client, file), 'utf8');
const inPublic = (file: string) => existsSync(path.join(client, 'public', file));

const pngSize = (file: string) => {
  const png = readFileSync(path.join(client, 'public', file));
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
};

it('ships every icon that index.html links to', () => {
  const icons = [...read('index.html').matchAll(/rel="(?:icon|apple-touch-icon)"[^>]*href="\/([^"]+)"/g)].map(match => match[1]);
  expect(icons).toHaveLength(2);
  expect(icons.filter(icon => !inPublic(icon))).toEqual([]);
});

it('ships every manifest icon at the size it declares, one of them maskable', () => {
  const config = read('vite.config.ts');
  const icons = [...config.matchAll(/src: '([^']+)',\s*sizes: '([^']+)'/g)];
  expect(icons.length).toBeGreaterThanOrEqual(2);
  for (const [, src, sizes] of icons) {
    expect(inPublic(src), src).toBe(true);
    expect(pngSize(src)).toBe(sizes);
  }
  expect(config).toContain("purpose: 'maskable'");
});
