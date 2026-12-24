import type { Imoveis, Site } from '../src/types';

type Tipo = 'casa' | 'apartamento' | 'terreno' | 'comercial' | 'rural';

const site = (name: string): Site => ({
  name,
  driver: 'axios',
  enabled: true,
  url: `https://${name}.invalid`,
  itemsPerPage: 30,
  getPaginateParams: () => ({}),
  adapter: async () => ({ imoveis: [], qtd: 0 }),
});

/** Nomes inventados: um print não pode atribuir anúncio falso a uma imobiliária de verdade. */
export const demoSites: Site[] = [
  'imobiliaria-ipe', 'casa-da-praca', 'chaves-do-vale', 'lar-tres-colinas',
  'portal-sapato-velho', 'imoveis-jatoba', 'corretora-girassol', 'predial-mogiana',
].map(site);

const BAIRROS = [
  'CENTRO', 'CIDADE NOVA', 'CITY PETROPOLIS', 'JARDIM ANGELA ROSA', 'JARDIM CONSOLACAO', 'JARDIM LUIZA',
  'JARDIM PAULISTANO', 'PARQUE PROGRESSO', 'RESIDENCIAL AMAZONAS', 'SAO JOSE', 'VILA APARECIDA', 'VILA SANTOS DUMONT',
];

// ---------------------------------------------------------------------------------------------
// Ilustrações: SVG embutido, para a demonstração não depender de foto (nem de casa) de ninguém.
// ---------------------------------------------------------------------------------------------

const CEUS = [['#7cc4f5', '#e6f5ff'], ['#f7b267', '#fde8cf'], ['#5a8fd8', '#cfe3ff'], ['#f29ca3', '#ffe9d6']];
const PAREDES = ['#f4efe6', '#e9d8c3', '#dfe7ea', '#f3d9c4', '#d9e2d0', '#efe3f0'];
const TELHADOS = ['#a8462f', '#7b3f2c', '#4d5865', '#93513a', '#5d4a42'];
const VERDES = ['#5e9c50', '#6bab5b', '#4f8c56'];

const pick = <T>(list: T[], n: number): T => list[((n % list.length) + list.length) % list.length];

const janela = (x: number, y: number, w: number, h: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#35506b"/><path d="M${x} ${y + h}L${x + w * 0.7} ${y}h${w * 0.2}L${x + w * 0.2} ${y + h}z" fill="#fff" opacity=".22"/><rect x="${x + w / 2 - 1.5}" y="${y}" width="3" height="${h}" fill="#fff" opacity=".7"/>`;

const arvore = (x: number, y: number, r: number, cor: string) =>
  `<rect x="${x - 6}" y="${y}" width="12" height="${r * 1.5}" fill="#6b4a33"/><circle cx="${x}" cy="${y - r * 0.4}" r="${r}" fill="${cor}"/><circle cx="${x - r * 0.4}" cy="${y - r * 0.6}" r="${r * 0.45}" fill="#fff" opacity=".12"/>`;

const cenario = (n: number, corpo: string): string => {
  const [topo, base] = pick(CEUS, n);
  const verde = pick(VERDES, n);
  return `<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${topo}"/><stop offset="1" stop-color="${base}"/></linearGradient></defs>`
    + `<rect width="800" height="560" fill="url(#c)"/><circle cx="${120 + (n * 97) % 560}" cy="86" r="34" fill="#fff" opacity=".65"/>`
    + `<path d="M0 372Q180 ${300 - (n * 13) % 40} 420 356T800 330V560H0z" fill="${verde}" opacity=".55"/><rect y="430" width="800" height="130" fill="${verde}"/>${corpo}`;
};

const DESENHOS: Record<Tipo, (n: number) => string> = {
  casa: n => {
    const parede = pick(PAREDES, n);
    const telhado = pick(TELHADOS, n * 3 + 1);
    const sobrado = n % 3 === 0;
    const y = sobrado ? 210 : 290;
    return cenario(n, arvore(110, 380, 58, pick(VERDES, n + 1))
      + `<rect x="190" y="${y}" width="330" height="${470 - y}" fill="${parede}"/><rect x="520" y="322" width="150" height="148" fill="${parede}"/><rect x="520" y="322" width="150" height="148" fill="#000" opacity=".06"/>`
      + `<path d="M165 ${y}L355 ${y - 92}L545 ${y}z" fill="${telhado}"/><rect x="510" y="304" width="176" height="20" fill="${telhado}"/>`
      + (sobrado ? janela(225, 245, 90, 62) + janela(395, 245, 90, 62) : '')
      + janela(225, 352, 100, 66) + `<rect x="372" y="346" width="62" height="124" rx="3" fill="${telhado}"/><circle cx="424" cy="410" r="4" fill="#f5d98a"/>`
      + `<rect x="540" y="360" width="112" height="110" fill="#8b97a3"/>${[375, 393, 411, 429, 447].map(l => `<rect x="540" y="${l}" width="112" height="3" fill="#fff" opacity=".35"/>`).join('')}`
      + '<path d="M372 470h62l40 90H330zM540 470h112l60 90H520z" fill="#d6d2c8"/>' + arvore(735, 420, 34, pick(VERDES, n + 2)));
  },
  apartamento: n => {
    const parede = pick(PAREDES, n + 2);
    const andares = 6 + (n % 3);
    const topo = 455 - andares * 46;
    const linhas = Array.from({ length: andares }, (_, i) => {
      const y = topo + 14 + i * 46;
      return [276, 352, 452].map(x => janela(x, y, 52, 26)).join('') + `<rect x="262" y="${y + 30}" width="256" height="4" fill="#000" opacity=".1"/>`;
    }).join('');
    return cenario(n, `<rect x="92" y="262" width="120" height="200" fill="#b9c4cf"/><rect x="590" y="226" width="130" height="236" fill="#aab8c6"/>`
      + `<rect x="250" y="${topo}" width="280" height="${470 - topo}" fill="${parede}"/><rect x="410" y="${topo}" width="28" height="${470 - topo}" fill="${pick(TELHADOS, n)}"/><rect x="242" y="${topo - 12}" width="296" height="12" fill="#5b6672"/>`
      + linhas + arvore(200, 424, 38, pick(VERDES, n)) + arvore(590, 424, 42, pick(VERDES, n + 1)) + '<rect y="486" width="800" height="74" fill="#6d737b"/><path d="M0 523h800" stroke="#fff" stroke-width="5" stroke-dasharray="46 34" opacity=".7"/>');
  },
  terreno: n => cenario(n, '<path d="M150 470L270 396H560L690 470L640 540H190z" fill="#c79a66"/><path d="M150 470L270 396H560L690 470" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="18 12"/>'
    + [150, 270, 415, 560, 690].map((x, i) => `<rect x="${x - 5}" y="${[430, 356, 356, 356, 430][i]}" width="10" height="44" fill="#6b4a33"/>`).join('')
    + arvore(80, 392, 46, pick(VERDES, n + 1)) + arvore(720, 372, 40, pick(VERDES, n + 2))
    + '<rect x="452" y="386" width="96" height="58" rx="4" fill="#1d4ed8"/><rect x="494" y="444" width="10" height="40" fill="#6b4a33"/><path d="M468 404h64M468 420h42" stroke="#fff" stroke-width="7"/>'),
  comercial: n => cenario(n, `<rect x="120" y="250" width="560" height="220" fill="${pick(PAREDES, n + 1)}"/><rect x="120" y="228" width="560" height="58" fill="${pick(TELHADOS, n + 2)}"/><rect x="300" y="244" width="200" height="26" rx="4" fill="#fff" opacity=".85"/>`
    + [150, 330, 510].map(x => `<rect x="${x}" y="318" width="140" height="152" fill="#35506b"/><path d="M${x} 470L${x + 98} 318h28L${x + 28} 470z" fill="#fff" opacity=".18"/>`).join('')
    + '<rect y="470" width="800" height="90" fill="#c9c4ba"/>'),
  rural: n => cenario(n, `<ellipse cx="590" cy="492" rx="150" ry="28" fill="#6fb6d9"/>` + arvore(90, 370, 66, pick(VERDES, n + 1))
    + `<rect x="230" y="340" width="270" height="118" fill="${pick(PAREDES, n)}"/><path d="M200 340L365 262L530 340z" fill="${pick(TELHADOS, n)}"/>` + janela(256, 368, 66, 46) + janela(410, 368, 66, 46)
    + '<rect x="344" y="372" width="44" height="86" fill="#6b4a33"/>' + arvore(700, 360, 54, pick(VERDES, n)) + '<path d="M0 520h800M0 540h800" stroke="#fff" stroke-width="5"/>'
    + Array.from({ length: 11 }, (_, i) => `<rect x="${i * 80}" y="506" width="8" height="46" fill="#fff"/>`).join('')),
};

const interior = (n: number): string => {
  const parede = pick(PAREDES, n + 3);
  return `<rect width="800" height="560" fill="${parede}"/><path d="M0 420h800v140H0z" fill="#b98a5e"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 100} 420l-${40 - i * 10} 140" stroke="#000" opacity=".12" stroke-width="3"/>`).join('')}`
    + janela(90, 110, 220, 170) + `<rect x="380" y="150" width="130" height="90" fill="#fff"/><rect x="392" y="162" width="106" height="66" fill="${pick(TELHADOS, n)}" opacity=".7"/>`
    + `<rect x="150" y="330" width="330" height="70" rx="18" fill="${pick(['#4f6d8f', '#7a8f6a', '#a76d5d'], n)}"/><rect x="130" y="370" width="370" height="66" rx="18" fill="${pick(['#5d7da2', '#8aa279', '#bb7f6e'], n)}"/>`
    + arvore(640, 330, 56, pick(VERDES, n)) + '<path d="M596 400h88l-14 60h-60z" fill="#e7e2d8"/>';
};

const imagem = (corpo: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" preserveAspectRatio="xMidYMid slice">${corpo}</svg>`)}`;

// ---------------------------------------------------------------------------------------------

const TITULOS: Record<Tipo, string[]> = {
  casa: ['Casa térrea com quintal e área gourmet', 'Sobrado com suíte e varanda', 'Casa reformada, pronta para morar', 'Casa de esquina com edícula', 'Casa com piscina e aquecimento solar'],
  apartamento: ['Apartamento com sacada e sol da manhã', 'Apartamento no 7º andar com elevador', 'Apartamento perto da universidade', 'Cobertura duplex com terraço'],
  terreno: ['Terreno plano em rua asfaltada', 'Lote de esquina pronto para construir', 'Terreno murado com projeto aprovado'],
  comercial: ['Salão comercial com vitrine', 'Galpão com pé-direito alto e mezanino', 'Sala comercial com recepção'],
  rural: ['Chácara com pomar e represa', 'Sítio formado a 12 km do centro'],
};
// A ordem define a mistura da lista: mais casas e apartamentos, como nos sites reais.
const TIPOS: Tipo[] = ['casa', 'apartamento', 'casa', 'terreno', 'casa', 'apartamento', 'comercial', 'casa', 'apartamento', 'rural'];
const PRECO_M2: Record<Tipo, number> = { casa: 2900, apartamento: 4100, terreno: 620, comercial: 2500, rural: 95 };
const TIPOS_COM_COMODOS: Tipo[] = ['casa', 'apartamento', 'rural'];

const TOTAL = 96;

/** Lista fixa (sem sorteio): o mesmo print sai igual em qualquer máquina. */
export const demoImoveis = (): Imoveis[] =>
  Array.from({ length: TOTAL }, (_, n) => {
    const tipoImovel = TIPOS[(n * 7) % TIPOS.length];
    const aluguel = n % 4 === 3 && tipoImovel !== 'terreno' && tipoImovel !== 'rural';
    const temComodos = TIPOS_COM_COMODOS.includes(tipoImovel);
    const quartos = temComodos ? 1 + ((n * 5) % 4) : 0;
    const areaTotal = { casa: 180 + ((n * 37) % 9) * 25, apartamento: 0, terreno: 200 + (n % 7) * 50, comercial: 120 + (n % 5) * 60, rural: 2000 + (n % 6) * 900 }[tipoImovel];
    const area = { casa: 72 + quartos * 28 + (n % 6) * 7, apartamento: 38 + quartos * 17 + (n % 5) * 4, terreno: 0, comercial: 60 + (n % 8) * 22, rural: 140 + (n % 4) * 30 }[tipoImovel];
    const base = area || areaTotal;
    const venda = Math.round(((tipoImovel === 'rural' ? areaTotal : base) * PRECO_M2[tipoImovel] * (0.82 + ((n * 11) % 9) * 0.05)) / 5000) * 5000;
    const valor = aluguel ? Math.max(850, Math.round((venda * 0.0052) / 50) * 50) : venda;
    const nomeSite = pick(demoSites, n * 3 + 1).name;

    return {
      site: nomeSite,
      titulo: pick(TITULOS[tipoImovel], n + Math.floor(n / 7)),
      descricao: 'Anúncio inventado para demonstração.',
      imagens: temComodos || tipoImovel === 'comercial'
        ? [imagem(DESENHOS[tipoImovel](n)), imagem(interior(n)), imagem(interior(n + 1))]
        : [imagem(DESENHOS[tipoImovel](n))],
      endereco: pick(BAIRROS, n * 5 + Math.floor(n / 12)),
      valor,
      area,
      areaTotal,
      quartos,
      banheiros: temComodos ? 1 + (quartos > 2 ? 1 : 0) + (n % 5 === 0 ? 1 : 0) : tipoImovel === 'comercial' ? 1 : 0,
      vagas: temComodos ? 1 + (n % 3 === 0 ? 1 : 0) : tipoImovel === 'comercial' ? n % 3 : 0,
      precoPorMetro: Math.round(valor / base),
      entrada: 0,
      link: `https://${nomeSite}.invalid/imovel/${1000 + n}`,
      tipo: aluguel ? 'aluguel' : 'venda',
      codigo: `EX-${1000 + n}`,
      tipoImovel,
    };
  });
