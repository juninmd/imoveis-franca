import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium, Page } from 'playwright';

/**
 * Regera os prints do README a partir da demonstração (`pnpm build && pnpm demo`).
 *
 *   pnpm screenshots                       # http://localhost:3000
 *   BASE_URL=... CHROME_PATH=... pnpm screenshots
 */
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const OUT_DIR = path.resolve('.github/assets/screenshots');

interface Shot {
  file: string;
  search: string;
  height?: number;
  dark?: boolean;
  mobile?: boolean;
  prepare?: (page: Page) => Promise<void>;
}

const toResults = async (page: Page) => {
  await page.locator('#resultados').evaluate(element => element.scrollIntoView({ behavior: 'instant' }));
  await page.getByRole('img', { name: /./ }).first().waitFor();
};

const shots: Shot[] = [
  { file: 'home.png', search: '?tipoImovel=casa&minPrice=350000', height: 1080 },
  { file: 'resultados-claro.png', search: '?tipoImovel=casa&minPrice=300000', prepare: toResults },
  { file: 'resultados-escuro.png', search: '?tipoImovel=apartamento&minPrice=200000', dark: true, prepare: toResults },
  { file: 'lista-aluguel.png', search: '?tipo=aluguel&view=list', prepare: toResults },
  { file: 'celular-busca.png', search: '', mobile: true },
  { file: 'celular-resultados.png', search: '?tipoImovel=casa&minPrice=300000', mobile: true, prepare: toResults },
  {
    file: 'celular-filtros.png', search: '', mobile: true,
    prepare: async page => {
      await toResults(page);
      await page.getByRole('button', { name: /abrir filtros/i }).click();
    },
  },
];

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    for (const { file, search, height = 850, dark, mobile, prepare } of shots) {
      const context = await browser.newContext({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1360, height },
        deviceScaleFactor: mobile ? 2 : 1,
        isMobile: mobile,
        hasTouch: mobile,
        colorScheme: dark ? 'dark' : 'light',
        reducedMotion: 'reduce',
        locale: 'pt-BR',
      });
      const page = await context.newPage();
      await page.goto(`${BASE_URL}/${search}`, { waitUntil: 'networkidle' });
      await prepare?.(page);
      await page.waitForTimeout(1200); // animação de entrada dos cartões
      await page.screenshot({ path: path.join(OUT_DIR, file) });
      console.log(file);
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error('Falha ao gerar os prints', error);
  process.exit(1);
});
