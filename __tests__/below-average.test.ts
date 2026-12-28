import { marcarAbaixoDaMedia } from '../src/below-average';
import { generateList } from '../src/imoveis';
import RedisConnection from '../src/infra/redis';
import { Imoveis } from '../src/types';

jest.mock('../src/infra/redis');
jest.mock('../src/sites', () => ({
  sites: [{ name: 'MockSite', enabled: true, url: 'http://mock.com', driver: 'axios', adapter: jest.fn() }],
}));

let n = 0;
const casa = (valor: number, over: Partial<Imoveis> = {}): Imoveis => ({
  site: 'mock', titulo: 'Casa', descricao: '', imagens: [], endereco: 'CENTRO', valor, area: 100, areaTotal: 200,
  quartos: 3, banheiros: 1, vagas: 1, link: `https://mock.test/${n++}`, precoPorMetro: 0, entrada: 0,
  tipo: 'venda', tipoImovel: 'casa', ...over,
});
const selos = (lista: Imoveis[]) => marcarAbaixoDaMedia(lista).map(i => i.abaixoDaMedia);

describe('marcarAbaixoDaMedia', () => {
  it('compara casas de áreas diferentes pelo m² do bairro', () => {
    // R$/m²: 3.000, 2.000, 3.200 e 3.100; mediana 3.050.
    expect(selos([
      casa(300_000), casa(240_000, { area: 120 }), casa(256_000, { area: 80 }), casa(310_000),
    ])).toEqual([false, true, false, false]);
  });

  it('dá o selo a partir de exatos 10% abaixo', () => {
    expect(selos([casa(270_000), casa(300_000), casa(310_000)])).toEqual([true, false, false]);
    expect(selos([casa(271_000), casa(300_000), casa(310_000)])).toEqual([false, false, false]);
  });

  it('usa a mediana: um anúncio caríssimo não faz os outros parecerem baratos', () => {
    expect(selos([casa(300_000), casa(310_000), casa(9_000_000)])).toEqual([false, false, false]);
  });

  it('não compara com menos de 3 anúncios', () => {
    expect(selos([casa(100_000), casa(300_000)])).toEqual([false, false]);
  });

  it('conta uma vez o mesmo imóvel anunciado por várias imobiliárias', () => {
    expect(selos([casa(100_000), casa(300_000), casa(300_000), casa(300_000)])).toEqual([false, false, false, false]);
  });

  it.each([
    ['bairro', { endereco: 'CITY PETROPOLIS' }],
    ['tipo de imóvel', { tipoImovel: 'apartamento' }],
    ['finalidade', { tipo: 'aluguel' as const }],
  ])('não mistura %s', (_, outro) => {
    expect(selos([casa(100_000, outro), casa(300_000), casa(310_000), casa(320_000)])[0]).toBe(false);
  });

  it('compara terreno e chácara pela área do terreno', () => {
    const lote = (valor: number, area: number, areaTotal: number) => casa(valor, { tipoImovel: 'terreno', area, areaTotal });
    // R$/m²: 300 (só area preenchida), 500 e 520.
    expect(selos([lote(60_000, 200, 0), lote(100_000, 0, 200), lote(130_000, 20, 250)])).toEqual([true, false, false]);
  });

  it.each([
    ['bairro', { endereco: '' }],
    ['tipo de imóvel', { tipoImovel: undefined }],
    ['área construída', { area: 0 }],
    ['área válida', { area: NaN }],
    ['preço', { valor: 0 }],
    ['finalidade definida', { tipo: 'ambos' as const }],
  ])('deixa sem selo e fora da conta quem não tem %s', (_, over) => {
    const barato = casa(1_000, over);
    expect(selos([barato, casa(270_000), casa(300_000), casa(310_000)])).toEqual([false, true, false, false]);
    expect(selos([barato, casa(100_000), casa(300_000)])).toEqual([false, false, false]);
  });
});

describe('generateList', () => {
  it('compara com o bairro inteiro, mesmo quando o filtro de preço só deixa os baratos', async () => {
    (RedisConnection.getKey as jest.Mock).mockResolvedValue([casa(200_000), casa(300_000), casa(310_000), casa(320_000)]);

    const lista = await generateList({ maxPrice: '250000' });

    expect(lista.map(i => [i.valor, i.abaixoDaMedia])).toEqual([[200_000, true]]);
  });
});
