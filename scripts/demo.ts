/**
 * Sobe a aplicação de verdade (Express, filtros, ordenação e front) com anúncios inventados.
 *
 * Só a camada de cache é trocada: cada site de exemplo já responde com a sua lista, então
 * nada é raspado, o Redis não é usado e o Chromium não abre. Serve para mexer na tela e para
 * gerar os prints do README sem depender da rede.
 *
 *   pnpm build && pnpm demo        # http://localhost:3000 (ou PORT=...)
 */
import RedisConnection from '../src/infra/redis';
import { sites } from '../src/sites';
import { demoImoveis, demoSites } from './demo-data';

// A lista é a mesma instância que o servidor e o pipeline leem.
sites.splice(0, sites.length, ...demoSites);

const imoveis = demoImoveis();

RedisConnection.getKey = async <T>(key: string): Promise<T | null> => {
  // A chave é `<site>-<parâmetros>` (cacheKeyFor); o array puro é lido como cache fresco.
  const site = demoSites.find(({ name }) => key.startsWith(`${name}-`));
  return (site ? imoveis.filter(imovel => imovel.site === site.name) : null) as T | null;
};
RedisConnection.setKey = async () => undefined;

console.log(`Demonstração com ${imoveis.length} anúncios inventados de ${demoSites.length} sites de exemplo.`);

import('../src/server.js').catch(error => {
  console.error('Falha ao subir a demonstração', error);
  process.exit(1);
});
