import { generateList } from '../src/imoveis';
import RedisConnection from '../src/infra/redis';
import { Imoveis } from '../src/types';
import { sites } from '../src/sites';

jest.mock('axios');
jest.mock('p-limit', () => ({ __esModule: true, default: () => (fn) => fn() }));
jest.mock('../src/infra/redis', () => {
  const impl = { getKey: jest.fn(), setKey: jest.fn() };
  return { __esModule: true, default: impl, RedisConnection: impl };
});
jest.mock('../src/sites', () => {
  const makeSite = (name: string) => ({
    name,
    enabled: true,
    url: `http://${name}.test`,
    driver: 'axios',
    itemsPerPage: 10,
    params: [],
    adapter: jest.fn(),
    getPaginateParams: () => ({}),
  });
  return { sites: [makeSite('SiteA'), makeSite('SiteB'), { ...makeSite('Off'), enabled: false }] };
});

const getKey = RedisConnection.getKey as jest.Mock;
const imovel = (site: string): Imoveis => ({
  site, titulo: `Casa ${site}`, descricao: '', imagens: [], endereco: 'CENTRO',
  valor: 100000, area: 50, areaTotal: 50, quartos: 2, link: `http://${site}.test/1`,
  banheiros: 1, vagas: 1, precoPorMetro: 2000, entrada: 20000,
});

describe('generateList: filtro por site', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getKey.mockImplementation(async (key: string) => {
      const envelope = (name: string) => ({
        v: 1,
        freshUntil: Date.now() + 60_000,
        lastGoodAt: Date.now(),
        data: [imovel(name)],
      });
      if (key.startsWith('SiteA-')) return envelope('SiteA');
      if (key.startsWith('SiteB-')) return envelope('SiteB');
      return null;
    });
  });

  it('lê o cache somente dos sites pedidos', async () => {
    const result = await generateList({ sites: ['SiteA'] });
    expect(result.map(item => item.site)).toEqual(['SiteA']);
    expect(getKey.mock.calls.every(call => String(call[0]).startsWith('SiteA-'))).toBe(true);
  });

  it('lê todos os sites habilitados quando o filtro vem vazio ou ausente', async () => {
    expect((await generateList({})).map(item => item.site).sort()).toEqual(['SiteA', 'SiteB']);
    expect((await generateList({ sites: [] })).map(item => item.site).sort()).toEqual(['SiteA', 'SiteB']);
  });

  it('não consulta nenhum site quando o filtro não casa', async () => {
    expect(await generateList({ sites: ['NaoExiste'] })).toEqual([]);
    expect(getKey).not.toHaveBeenCalled();
    expect(sites.find(site => site.name === 'Off')?.enabled).toBe(false);
  });
});
