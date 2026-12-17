import axios from 'axios';
import { cacheKeyFor, retrieveContent } from '../src/imoveis';
import { Site } from '../src/types';

jest.mock('axios');
jest.mock('../src/infra/redis');

// O Jest 30 passou a contar os "else" implícitos destes `if`; os casos abaixo
// eram exercitados por nenhum teste.
describe('ramos sem else explícito', () => {
  afterEach(() => jest.clearAllMocks());

  it('cacheKeyFor ignora parâmetro com tradução vazia', () => {
    const site = {
      name: 'traducao-parcial',
      translateParams: { currentPage: 'pagina', maxPrice: 'precoMax', minPrice: '' },
    } as unknown as Site;
    const base = { maxPrice: 350000, minPrice: 1000 } as any;
    // minPrice não chega ao site (tradução vazia), então não muda a chave.
    expect(cacheKeyFor(site, base)).toBe(cacheKeyFor(site, { ...base, minPrice: 2000 }));
    expect(cacheKeyFor(site, base)).not.toBe(cacheKeyFor(site, { ...base, maxPrice: 900000 }));
  });

  it('retrieveContent (axios) rejeita quando o waitFor não aparece no HTML', async () => {
    (axios.get as jest.Mock).mockResolvedValue({ data: '<html>sem o marcador</html>' });
    const site = { driver: 'axios', waitFor: 'marcador-que-falta' } as unknown as Site;
    await expect(retrieveContent('https://exemplo.com.br', site)).rejects.toThrow('Html content not found');
  });
});
