import { buildCasasoftSites, parseCasasoft } from '../src/sites/platforms/casasoft';

const payload = {
  data: {
    total: 2,
    resultado: [
      {
        imovelCidade: 'Franca',
        imovelTipoDescricao: 'Apartamento',
        imovelBairro: 'Centro',
        imovelReferencia: '123',
        imovelValorVenda: 350000,
        imovelValorLocacao: 1800,
        imovelAreaUtil: 70,
        imovelAreaTotal: 90,
        imovelQuartos: 2,
        imovelBanheiros: 1,
        imovelVagas: 1,
        fotos: [{ arquivoURL: 'https://img.example.com/1.jpg' }],
      },
    ],
  },
};

describe('casasoft', () => {
  const [venda, aluguel] = buildCasasoftSites({ clientId: '15230', name: 'imobiliariaatual.com.br' });

  it('dá nomes únicos por finalidade para venda e aluguel não compartilharem cache', () => {
    expect([venda.name, aluguel.name]).toEqual([
      'imobiliariaatual.com.br - Comprar',
      'imobiliariaatual.com.br - Alugar',
    ]);
    expect(venda.name).not.toBe(aluguel.name);
  });

  it('mantém o host do anúncio e identifica o site pelo nome da finalidade', async () => {
    const vendaResult = await venda.adapter(payload as any);
    const aluguelResult = await aluguel.adapter(payload as any);

    expect(vendaResult.imoveis[0]).toMatchObject({
      site: 'imobiliariaatual.com.br - Comprar',
      valor: 350000,
      link: 'https://www.imobiliariaatual.com.br/imovel/apartamento/venda/franca/centro/123',
    });
    expect(aluguelResult.imoveis[0]).toMatchObject({
      site: 'imobiliariaatual.com.br - Alugar',
      valor: 1800,
      link: 'https://www.imobiliariaatual.com.br/imovel/apartamento/locacao/franca/centro/123',
    });
  });

  it('parseCasasoft sem displayName usa o host como site', async () => {
    const result = await parseCasasoft(payload, 'imobiliariaatual.com.br', '15230', 'v');
    expect(result.imoveis[0].site).toBe('imobiliariaatual.com.br');
  });
});
