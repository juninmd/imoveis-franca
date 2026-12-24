import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { build, type Rolldown } from 'vite';
import { expect, it } from 'vitest';

/** Camadas de topo na ordem em que o navegador as registra (a primeira aparicao vale). */
const layerOrder = (css: string): string[] => {
  const names = [...css.matchAll(/@layer\s+([^{;]+)[{;]/g)]
    .flatMap(match => match[1].split(','))
    .map(name => name.trim().split('.')[0]);
  return [...new Set(names)];
};

it('bundles the design system above the Tailwind reset and below the utilities', async () => {
  const result = await build({
    root: path.resolve(import.meta.dirname, '..'),
    configFile: false,
    logLevel: 'silent',
    plugins: [tailwindcss()],
    build: { write: false, rolldownOptions: { input: path.resolve(import.meta.dirname, 'main.tsx') } },
  }) as Rolldown.RolldownOutput;

  const css = result.output
    .filter(file => file.type === 'asset' && file.fileName.endsWith('.css'))
    .map(file => String((file as Rolldown.OutputAsset).source))
    .join('');
  const relevant = layerOrder(css).filter(name => ['base', 'sonido', 'utilities'].includes(name));

  expect(relevant).toEqual(['base', 'sonido', 'utilities']);
}, 60_000);
