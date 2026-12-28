import { Imoveis } from './types';

/** Menos anúncios que isto não dizem qual é o preço do bairro. */
const MIN_ANUNCIOS = 3;
/** Vale o selo quem está pelo menos 10% abaixo da mediana. */
const LIMITE = 0.9;
/** Nestes o que se compra é o chão; nos demais, a área construída. */
const TIPOS_POR_TERRENO = ['terreno', 'rural'];

const areaDeComparacao = ({ tipoImovel, area, areaTotal }: Imoveis): number =>
  TIPOS_POR_TERRENO.includes(tipoImovel) ? areaTotal || area : area;

const mediana = (valores: number[]): number => {
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = ordenados.length >> 1;
  return ordenados.length % 2 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2;
};

/**
 * R$/m² do anúncio e o grupo em que ele se compara: bairro, tipo de imóvel e finalidade.
 *
 * O R$/m² é recalculado aqui porque cada adapter escolhe uma área diferente para `precoPorMetro`.
 * Fica sem comparação quem não tem bairro, tipo, preço ou área, e também a finalidade `ambos`:
 * ali venda e aluguel vêm misturados, e todo aluguel pareceria uma pechincha.
 */
const comparar = (imovel: Imoveis): { grupo: string; preco: number; anuncio: string } | null => {
  const { endereco, tipoImovel, tipo, valor } = imovel;
  const area = areaDeComparacao(imovel);
  if (!endereco || !tipoImovel || (tipo !== 'venda' && tipo !== 'aluguel') || !(valor > 0) || !(area > 0)) {
    return null;
  }
  return { grupo: `${endereco}|${tipoImovel}|${tipo}`, preco: valor / area, anuncio: `${valor}|${area}` };
};

/** Marca com `abaixoDaMedia` quem está 10% ou mais abaixo da mediana de R$/m² do seu grupo. */
export const marcarAbaixoDaMedia = (imoveis: Imoveis[]): Imoveis[] => {
  // A chave é preço + área: o mesmo imóvel anunciado por três imobiliárias conta uma vez só.
  const grupos = new Map<string, Map<string, number>>();
  const comparacoes = imoveis.map(comparar);
  for (const item of comparacoes) {
    if (item) {
      const precos = grupos.get(item.grupo) ?? new Map<string, number>();
      grupos.set(item.grupo, precos.set(item.anuncio, item.preco));
    }
  }

  const medianas = new Map<string, number>();
  for (const [grupo, precos] of grupos) {
    if (precos.size >= MIN_ANUNCIOS) {
      medianas.set(grupo, mediana([...precos.values()]));
    }
  }

  return imoveis.map((imovel, i) => {
    const item = comparacoes[i];
    const abaixoDaMedia = !!item && item.preco <= (medianas.get(item.grupo) ?? 0) * LIMITE;
    return { ...imovel, abaixoDaMedia };
  });
};
