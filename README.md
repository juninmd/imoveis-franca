<p align="center">
  <img src="./client/public/favicon.svg" alt="Logotipo do Imóveis Franca: três casas em degrau sobre fundo azul" width="104">
</p>

# Imóveis Franca

[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6.svg)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)]()

Web scraper de imóveis em Franca/SP. Coleta dados de anúncios de imóveis para análise e consulta.

## Funcionalidades

- Web scraping de sites de imóveis em Franca-SP (~171 provedores entre imobiliárias e portais)
- Cache com Redis para otimização (stale-while-revalidate e cache negativo)
- API REST para consulta dos dados
- Frontend React com filtros, ordenação, favoritos, galeria de imagens e modo claro/escuro

## Capturas de tela

Interface da busca com resultados reais obtidos localmente pelo Docker Compose.

### Comprar

![Tela de compra com filtros laterais e anúncios de imóveis em Franca](./.workflow/49-plataforma-moderna-compra-aluguel/screenshots/docker-live-comprar-images-fixed.png)

### Alugar

![Tela de aluguel com filtros laterais e 229 anúncios disponíveis](./.workflow/49-plataforma-moderna-compra-aluguel/screenshots/docker-live-aluguel-real.png)

## Stack

- **Linguagem:** TypeScript 6.0
- **Runtime:** Node.js >= 22.12 (CI em Node 22; imagem Docker em Node 24)
- **Framework:** Express 5
- **Scraping:** Puppeteer (Chromium), Cheerio, Axios
- **Cache:** Redis (ioredis), opcional
- **Frontend:** React 19, Vite 8, Tailwind CSS 4, `@juninmd/sonido`, React Query e Virtuoso
- **Testes:** Jest (backend) e Vitest + Testing Library (`client/`)
- **Lint:** ESLint 10 (flat config)
- **Gerenciador de pacotes:** pnpm 10 (`pnpm-lock.yaml` e `client/pnpm-lock.yaml`)
- **CI/CD:** GitHub Actions

## API

`GET /api/imoveis` — devolve `{ data: Imovel[], total: number }`.

| Parâmetro | Tipo | Observação |
|---|---|---|
| `tipo` | `venda` \| `aluguel` | outros valores são ignorados |
| `minPrice`, `maxPrice` | número | limitado a 20.000.000 |
| `minArea`, `maxArea`, `minAreaTotal`, `maxAreaTotal` | número | limitado a 10.000 m² |
| `minBedrooms`, `minBathrooms`, `minVacancies` | número | limitado a 50 |
| `address` | string ou lista | até 30 bairros, 120 caracteres cada |
| `sites` | string ou lista | nomes retornados por `GET /api/sites`; apenas esses sites são consultados |
| `tipoImovel` | string ou lista | `casa`, `apartamento`, `terreno`, `rural`, `comercial`; anúncios sem tipo reconhecido continuam na lista |
| `q` | texto | busca em título, descrição, bairro e código, sem diferenciar acento ou caixa (até 100 caracteres) |

Valores inválidos são descartados em vez de gerarem erro. As rotas `/api/*` estão limitadas a
60 requisições por minuto por IP (`429` com `Retry-After` acima disso), porque cada miss de
cache dispara um scraping completo.

`GET /api/sites` — devolve `{ data: string[] }` com os nomes dos provedores habilitados
(cache HTTP de 1 h).

`GET /healthz` — health check para orquestradores, sem dependência de Redis.

## Variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3000` | porta do servidor |
| `REDIS_HOST` | `redis.databases.svc.cluster.local` | host do Redis |
| `REDIS_PORT` | `6379` | porta do Redis |
| `REDIS_PASSWORD` | — | senha, quando houver |
| `TRUST_PROXY` | — | quantidade de proxies confiáveis à frente (inteiro >= 0); sem ele `req.ip` usa o endereço do socket |

O Redis é opcional: se estiver fora do ar a API continua respondendo, só sem cache.

### Cobertura de providers

Tetos de páginas dos portais, medidos contra o que cada um realmente serve (venda): ZAP e VivaReal têm ~5.350 anúncios mas só entregam ~50 páginas por busca (a 60 volta vazio), então o teto é 55 (1.408 e 1.128 anúncios no smoke, contra ~900 com o teto antigo de 30); o OLX serve as 97 páginas de 50 e o teto subiu de 20 para 100 (4.808 anúncios em ~58 s, antes ~1.000); o Chaves na Mão serve até a página 99 e responde 403 a partir da 100, então o teto é 99 (1.469 anúncios em ~5 s, antes ~600); o Imovelweb devolve vazio a partir da página 31 e continua em 30. Para passar do limite de ~50 páginas, a venda do ZAP e do VivaReal é dividida em 9 faixas de preço (`precoMinimo`/`precoMaximo`, `ZAP_GROUP_SALE_BANDS`) que o pipeline varre em sequência (`appendParams`); as bordas repetem anúncios e o dedupe por link os remove. Resultado no smoke: ZAP 4.773 e VivaReal 5.151 anúncios únicos de venda (antes ~1.400 e ~1.100) em ~2 min cada. Chaves na Mão e Imovelweb não aceitam filtro de preço, mas têm listagem por tipo de imóvel, que o pipeline varre como variantes (`variants`/`variantPageUrl` no `buildPortalSites`; `getPaginateParams(page, params)` recebe a variante da vez): no Chaves na Mão a venda (~3.600 anúncios, site para na página 99) passou de 1.469 para 3.284 anúncios únicos varrendo casas, apartamentos, terrenos, chácaras, comerciais, coberturas e fazendas; no Imovelweb o Cloudflare exige verificação a partir da página 5 (o Chromium headless não resolve, nem com JS), então cada listagem rende 4 páginas e a venda por tipo (casas, apartamentos, terrenos, comerciais, rurais) passou de ~120 para 571 anúncios únicos. Depois de ~100 requisições seguidas o Chromium compartilhado passou a devolver páginas vazias; uma primeira página vazia numa faixa agora recicla o navegador (`browser.recycle`, o antigo fecha após 90 s para não derrubar páginas de outros sites) e tenta de novo até 2 vezes. Anunciantes sem site próprio (F G B, EGX, BCA, corretores individuais) entram por esses portais. `deztop.com` (classificado com anúncios de corretores e proprietários, o mesmo catálogo do mgfimoveis.com.br) entrou como portal: serve até a página 96 por busca (a 97 volta à primeira), então a venda (~8.900 anúncios) é fatiada em 7 faixas de preço (`pricemin`/`pricemax`, maior faixa ~2.060 anúncios) e o aluguel (~1.650) cabe numa busca só; o placeholder "R$1" de preço sob consulta é descartado. Smoke: 6.589 anúncios únicos de venda em ~31 s e 1.262 de aluguel em ~5 s. Mercado Livre Imóveis exige login (redirect `negative_traffic`) e não entrou; 123i, RE/MAX, Lopes, Century 21, Trovit e Mitula não renderam anúncios de Franca; o diretório guiaimobiliarias.com foi relido: os domínios vivos com Franca (Neoka, Locallize Gold) já estavam registrados e os demais (Ildeu, Conquista, Perplan) não mostraram catálogo de Franca; o resto não resolve DNS. Busca por telefone e por nome dos corretores individuais do ZAP não achou site de nenhum deles; os que aparecem como "direto com proprietário" são donos, não corretores. `bamboonegociosimobiliarios.com.br` (plataforma Imoflex, ISO-8859-1, só venda) entrou: a paginação por GET funciona via `Submit=N` com `PagAtual=2` (10 cartões na 1ª página, 5 na 2ª, vazio a partir da 3ª); o catálogo inclui cidades vizinhas, então o parser filtra por "Tipo - Franca" (13 de 15 anúncios no smoke).

Além das imobiliárias locais, o scraping cobre os portais Casamineira, Chaves na Mão, Imovelweb, VivaReal, ZAP e OLX (venda e aluguel). `npx tsx scripts/list-advertisers.ts` lista os anunciantes de Franca no Chaves na Mão por volume, para achar lacunas. Cada anunciante grande sem provider deve ter o site procurado por sondagem de domínio, não só por busca na web: foi assim que apareceram `soldimob.com.br` (API Kenlo), `jlbarcellosimoveis.com.br` (WordPress/Houzez), `s2iinteligenciaimobiliaria.com.br` (API Tecimob, identificada pelo cabeçalho `x-domain`; as fotos vêm do detalhe de cada imóvel), `belavistarp.com.br` (catálogo `/llms.txt`, o mesmo formato da Ferreira Ferreira; só os anúncios de Franca são mantidos) e `menezesimobi.com.br` (Mariane Menezes Negócios Imobiliários, plataforma Univen/Tokko com ~1.000 anúncios de Franca misturados aos da rede regional; achado pelo nome completo do anunciante, e não por variações do nome da corretora). `imobiliariavale.com.br` (plataforma Simob/Flexpro: o site descobre o tenant em `simob.com.br/.../params?host=` e usa um Bearer público; fotos e áreas vêm do detalhe), `mudare.imb.br` (plataforma Imoview: `POST /retornar-imoveis-disponiveis`, limite de 20 registros por página) e `begimoveissp.com.br` (B&G/BEG Imóveis, de São Paulo, com ~11 anúncios em Franca lidos do JSON-LD). `jresendeimoveis.com.br` (J. Resende, de Ribeirão Preto, com carteira em Franca; plataforma Kurole em ISO-8859-1), `vivendanegociosimob.com.br` (Vivenda Negócios Imobiliários, site em ISO-8859-1 que o Chaves na Mão listava como "Vivenda Imobiliária"; achado pelo telefone e pelo endereço da página de detalhe do anúncio, ~200 anúncios de venda), `sramosimoveis.com.br` (007 SRamos, credenciada Caixa) e `fcaimoveis.com.br` (FCA, leilões e Caixa), ambos na plataforma Colibex (`POST /api` filtrado por Franca: 19 e 25 imóveis de venda). Os domínios homônimos de outras cidades (Larraz) não são da mesma empresa.

Uma segunda enumeração vem dos anunciantes do Casamineira (`"publisher"` no JSON embutido da página): Imobiliária Vale, Leite Pimenta, Oliveira Imóveis Franca, Arbo, RE/MAX Par Imob, Santa Maria e L4S/L4S Brasil (a L4S é a plataforma Leads4Sales que publica as vitrines de imobiliárias já cobertas, como a Plano). A Mundial Imóveis é de Ribeirão Preto, sem anúncios de Franca; DreamCasa é de Ilhéus/BA.

Uma terceira enumeração foi feita no ZAP e no VivaReal (o JSON embutido de cada página traz `advertiser` com nome, CRECI e telefone): os anunciantes com volume são Mariane Menezes, Pimenta Imóveis, JL Barcellos, Carlos Antonio Soares (Carlos Imóveis), Mercado Imóveis, Assescon, J. Resende, Comerian e Galo Branco Administradora de Bens, todos com provider exceto o último (sem site próprio; o `galobranco.com.br` é um posto de combustível). A primeira versão dessa enumeração era parcial (o regex de `advertiser` só casava ~5 de 30 anunciantes por página e um navegador reaproveitado deixava de receber páginas); com o regex robusto e um Chromium novo por página, o ZAP entrega ~50 páginas de venda e ~34 de aluguel, o que revelou mais anunciantes (ver abaixo). O OLX não expõe o anunciante nos cartões da listagem, então não dá para enumerá-lo por ali.

A enumeração completa do ZAP/VivaReal trouxe `diasediasimobiliaria.com.br` (Dias & Dias, mesmo CMS ISO-8859-1 da Vivenda, agora em `platforms/gridlist.ts`), `soniaeramalhoimoveis.com.br` (Sônia & Ramalho, plataforma Kurole como a J. Resende, em `platforms/kurole.ts`) e `ispernassifimobiliaria.com.br` (Isper Nassif: `POST assets/ajax/imoveis.php?option=buscarimoveis`, `offset` em itens com 9 por página, ~13 s por requisição; o catálogo traz negociados, então cada finalidade só aceita itens "disponível"; descrições às vezes vêm em base64). Os cartões do gridlist passaram a descartar outras cidades pelo `.loc` ("bairro / Cidade - UF"): Vivenda caiu de 202 para 183 e Dias & Dias de 172 para 148 anúncios. `nbimobiliaria.com.br` (N&B Imóveis, ASP clássico em UTF-8, carteira de Franca com ~4 locações e nenhuma venda no momento; o cartão não traz cômodos nem área). Anunciantes que ainda não têm provider: F G B (84 anúncios, só Instagram/VivaReal), EGX, BCA e Galo Branco (sem site próprio), Só Flats e A.F. (sites não confirmados) e corretores individuais (CRECI -F). Lago (Ribeirão Preto), Siga (Cachoeirinha) e Araújo Júnior foram sondados e não anunciam em Franca. Uma busca web pelos nomes que faltavam não achou F G B, EGX nem BCA, mas listou agências de Franca ainda sem provider: `atitudeimoveisoficial.com.br` (Atitude Imóveis, ImobiBrasil com `/llms.txt`, 42 anúncios de venda; o certificado TLS do domínio não confere, então o catálogo e os links ficam em http, e o parser compartilhado ganhou `upgradeHttps=false`) e `olafranca.com.br` (Olá Franca, a mesma plataforma Univen/Tokko da Menezes, reaproveitando `parseMenezes`: ~1.060 anúncios de venda e 5 de locação, sem nenhum anúncio em comum com a Menezes). França Prime é de São Paulo e foi descartada. Um diretório de imobiliárias de Franca (guiaimobiliarias.com) serviu de nova fonte: comparar os domínios dele com `src/sites` achou `camargoimoveisfranca.com.br` (11 anúncios) e `jlimoveisfranca.com.br` (113), ambos ImobiBrasil via o novo `buildLlmsSite`; `goncalvesdonzelli.com.br` (1 venda e 7 locações em Franca) e `patrimoniosimob.com.br` (48 vendas; o antigo `hrsantos.com.br` redireciona para ele), ambos Tecimob via `platforms/tecimob.ts`, agora compartilhado com a S2I (o campo `transaction` separa venda de aluguel). `calixtoimoveis.com.br` redireciona para a C15, que já existia, e uns 18 domínios do diretório estão fora do ar. As demais páginas do diretório (13 no total) renderam `senhorferreira.com.br` (19 vendas) e `ednaimoveis.com.br` (22 vendas), ambas no CMS gridlist da Vivenda; `vencerimoveis.com.br` (WordPress/MyHome: `GET /wp-json/wp/v2/estate`, 46 vendas em Franca, tipo/cidade/bairro lidos das classes de taxonomia) e `imoveismorar.com.br` (Kenlo, 134 vendas; a API de locação responde vazia). O parser Kenlo saiu da Sold para `platforms/kenlo.ts`. `aluvend.com.br` (Fastimob: listagem HTML única em `/imoveis/pagina-N` com venda e locação misturadas; a finalidade e a cidade vêm do link do cartão, então os dois sites varrem as mesmas ~6 páginas; 37 vendas e 15 locações; só a foto de capa vem na listagem) e `loft.com.br` (marketplace Next.js: `__NEXT_DATA__` de `/venda|aluguel/imoveis/sp/franca?pagina=N`, 38 por página, 1.317 vendas e 160 locações no total; os anúncios das parceiras que já têm provider — Matriz, Salomão Ferreira, B&G — são descartados para não duplicar, sobrando ~500 vendas e ~30 locações de L4S, Maria Rita, Jônadas e outras sem site próprio; fotos `mobile_*` pois a versão cheia dá 403). Os nomes do ZAP que ainda faltavam renderam, por busca web e fingerprint, `chavecertafranca.com.br` (Tiago Domiciano, Tecimob: 30 vendas), `vitalizeimoveisfrancasp.com.br` (ImobiBrasil: 124 vendas) e `lcastroimoveis.com.br` (Castro Corretor, cartões Vue renderizados no servidor em `/a-venda` e `/para-alugar?pagina=N`, ~210 vendas e 5 locações; as respostas variam um pouco entre rodadas, sugerindo limite de taxa). RE/MAX Smart Map, Wiser e Coimbra do ZAP são de outras cidades ou aliases (Rocha Coimbra já existia). Ficaram de fora: Aicon (só 10 posts WordPress, preço quase sempre ausente), QuintoAndar (a busca vem de uma API interna, sem resultados no HTML), CliqueiMudei/Mitula (agregadores que só repetem as imobiliárias), Ildeu (Imobzi, foco em litoral e chácaras, 80 imóveis sem Franca na venda) e Vitta Residencial e Território Urbano (incorporadora e consultoria).

Sem provider próprio, por não terem site de imobiliária (a listagem do Chaves na Mão e do Casamineira não expõe o site do anunciante, então cada nome foi buscado nos portais): Leite Pimenta e outros corretores individuais (o Casamineira os marca como tipo 4 e o registro de Leite Pimenta é CRECI-F, de pessoa física, enquanto as imobiliárias têm CRECI-J), Oliveira Imóveis Franca (só aparece em rede de portais) e Santa Maria (só tem CNPJ no portal). O Arbo é um marketplace estadual, não uma imobiliária de Franca. Todos anunciam pelos portais, que já são cobertos.

Avaliados e **não adicionados**: Olá Franca (1 imóvel e nenhum aluguel, mesmo executando o JavaScript), Imobiliária Conquista (conteúdo de Joinville/SC), Lago (5 anúncios), Wimoveis (mesmo inventário do Imovelweb), Trovit (401 para axios; agrega anúncios de outros sites), QuintoAndar (`total: 0` para Franca), Netimóveis (Chromium renderiza "0 imóveis encontrados" para Franca), Mercado Livre Imóveis (redireciona para login), Wimoveis (os 30 primeiros IDs são idênticos aos do Imovelweb e a página 5 tem o mesmo bloqueio do Cloudflare, então não acrescenta nada) e apto.vc (só 3 empreendimentos na planta em Franca, preço "a partir de"). O Deztop, que estava nesta lista, entrou: ele tem anúncios próprios de corretores e proprietários. Uma varredura de saúde de todos os sites (1 página cada) achou 41 de 160 com 0 anúncios; o primeiro a ser aberto, o Neoka, era um provider que regrediu em silêncio: a URL `/imoveis` da Fastimob ignora filtros e abre listando aluguéis, e o parser antigo descartava tudo que não fosse venda. Neoka, Diniz Martins, Projeto e Casa Bella foram migrados para `buildFastimobSites` (varre `/imoveis/pagina-N` e filtra finalidade e cidade no parser): Neoka foi de 0 para 13 de venda + 15 de aluguel, Projeto de 0 para 15 + 49, e Diniz Martins e Casa Bella ganharam aluguel (34 + 26 e 58 + 27). Os nomes mudaram para `<domínio> - Comprar/Alugar`. A triagem dos zeros achou uma causa raiz maior: 9 sites registrados não declaravam `params` e `retrieImoveisSite` só fazia a busca única quando `params` era `[]`, então com `params` ausente ele pulava o site sem fetch nem log (o tipo declara o campo opcional). Corrigido; entram Imobiliária Franca (200 anúncios), Acrópole (95), VLICIT (18), francaimoveis.net (21), Única (15) e imoveisemfranca (8). Imperador (404) continua em 0. Nova Aliança (Rio de Janeiro), Atual (Londrina/PR) e GN (DDD 31, sem menção a Franca) foram removidos: não são imobiliárias de Franca e nunca renderiam anúncios. Dois deles repetiam a primeira página: Única (a URL base já tinha `?finalidade=venda` e a paginação anexava um segundo `?`) passou de 15 para 312 anúncios, e francaimoveis.net (a paginação é um POST de formulário e o driver fazia GET) de 21 para 46. imoveisemfranca continua com 8: o portal MaxmasImob ignora `?page=` (página 1 e 2 idênticas). Jardini e Espaço Nobre (plataforma Projetive, agora em `platforms/projetive.ts`) estavam em 0: o pipeline montava a URL com a query e ainda repassava `params` ao axios, duplicando os parâmetros, e a API respondia 500; além disso o Jardini exige o cabeçalho `x-tenant-host`. Corrigido no pipeline (com URL completa em `getPaginateParams` não se repassa `params`). Como a paginação por offset da API repete anúncios com uma ordem só, o Jardini varre duas ordens (`recent` e `featured`): de 0 para 1.912 anúncios únicos de venda (o total da API, 2.260, conta repetidos) e o Espaço Nobre de 0 para 481. O C15 (Imoview) passou de 0 para 144 anúncios de venda e 81 de aluguel: o PHP do tenant dá erro fatal (`count()` em string) quando `extras` vai como string e um aviso quando faltam `retornomapaapp`/`codigoempreendimentomae`; o formulário de `buildImoviewSites` deixou de enviar `extras` e passou a enviar os dois campos (o Mudare aceita os dois formatos). Plano, GN, Parra, Jedison e Calixto não são Imoview (0 pelo mesmo endpoint). O restante dos zeros: domínio sem DNS (`moraremfranca`, `imobiliariapereira`, `magnaimoveisfranca`), domínio expirado (`matriz.site`), TLS inválido (`novaesimoveis`) e 404 (Zago, Século 21, Lemos, Colina, ANZ, Franca Empreendimentos); Mazza, Parra, Botelho, Jedison, Jardini, C15, Rocha Coimbra, GN, Pimenta, NB e Plano respondem 200 mas o parser lê 0 e não foram corrigidos. O diretório listamais.com.br (65 agências de Franca) foi cruzado com os providers: Diniz & Martins, Transação e Jardini já estavam registrados, e para as demais (Queiroz, C2, Confiança, Pierval, Tatão, Chalé, Anchieta, Projeção, Jomar, São João, Wm, Alvorada, Sollus, Salomão, Grupo União, Valim, Vale, Ética, Siel, Fumagali, Pratikka, Silva & Mendes, Archetti & Maglio, Derminio, Facilita, Futura) não existe site próprio localizável: os domínios que resolvem pertencem a empresas de outras cidades e o resto não resolve DNS. Como checagem de saturação, as descrições de 621 anúncios do Deztop (as 3 primeiras páginas de cada faixa de preço) foram varridas atrás de domínios de anunciantes: o único de imobiliária recorrente foi `rrandradeimoveis.com.br` (já registrado); o resto era ruído de texto, uma imobiliária de Campinas, um domínio morto e um portal de leilão judicial.

Mais três correções de providers que estavam em 0 ou só liam a página 1: o Jedison (Tokko, template `resultado_lista`, renderizado no servidor em `/comprar` e `/alugar` com `/pagina-N/`) foi reescrito e passou de 0 para 16 de venda e 35 de aluguel; o Mazza (Next.js/imobiu) perdeu a listagem porque o id das linhas do payload RSC passou a ser hexadecimal (`3a:{"items":[...`) e o regex só aceitava dígitos, e voltou com 60 anúncios; e o pipeline descartava o `params` de paginação de sites sem `params` próprios (`requestParams` indefinido), então Mazza, VLICIT, Parra e Imperador só buscavam a página 1 — agora a página entra na URL. Como a query já vai no `link`, ela também deixou de ser repassada ao axios.

Matriz Imobiliária: o provider apontava para `matriz.site`, domínio expirado (a página diz "Your domain is expired"), e estava registrado duas vezes. O site vivo é `matrizimobiliaria.com.br` (Vista com template `card-imovel`, 24 por página, `?pagina=N`, 34 páginas); o `llms.txt` dele é só um índice editorial, não o catálogo, então o provider lê o HTML. Os cartões de Franca vêm sem cidade no título e só os das outras cidades trazem ", Cidade". Smoke: 687 anúncios de venda e 157 de aluguel (antes: 0), todos com imagem e área. Outros provedores em 0 sem causa corrigível: `cidadenovaimoveis.com.br` mostra "95 imóveis encontrados" mas não renderiza nenhum cartão (nem com JavaScript), `nbimobiliaria.com.br` não tem imóveis à venda no momento, e `imobiliariapimentafranca.com.br` não renderiza preços e ignora a paginação.

### Cache

Cada site tem a sua entrada no Redis (`src/infra/site-cache.ts`):

- **Fresco (~1 h, com jitter de ±10%)**: devolvido direto, sem scraping.
- **Vencido (até 24 h depois)**: devolvido na hora e revalidado em segundo plano (stale-while-revalidate), então o usuário não espera o scraping quando o TTL vence.
- **Site fora do ar**: se a revalidação volta vazia, os dados antigos são mantidos e a próxima tentativa só ocorre em 5 min.
- **Primeiro acesso sem dados**: resultado vazio vira cache negativo de 5 min.

Portais enormes (`casamineira`, `chavesnamao`, `imovelweb`, `vivareal`, `zapimoveis`, `olx`) têm `maxPages` por site para limitar o custo de cada scraping. `zapimoveis`, `vivareal`, `imovelweb` e `olx` usam o Chromium (`driver: 'puppet'`) porque o `axios` recebe `403`.

## Instalação e desenvolvimento

Requer Node.js >= 22.12 e pnpm 10.

```bash
pnpm install
```

Backend, frontend e validações:

```bash
# Lint do backend/scripts
pnpm run lint

# Testes do backend (Jest) com cobertura
pnpm run test:coverage

# Build completo: instala/builda o client e compila o TypeScript do servidor
pnpm run build

# Iniciar o servidor (porta 3000 por padrão)
pnpm start

# Frontend em modo dev (Vite em :5173, proxy de /api e /healthz para :3000)
cd client && pnpm install && pnpm run dev

# Lint e testes do frontend
cd client && pnpm run lint && pnpm run test:coverage
```

Para servir o frontend pelo próprio Express, rode `pnpm run build` antes de `pnpm start`: o
servidor estático aponta para `client/dist`.

## Uso

```bash
pnpm run build
pnpm start

# Health check
curl -fsS http://localhost:3000/healthz
```

## Estrutura

- `src/index.ts`: entrypoint; inicia o servidor e aquece o cache com `generateList({})`
- `src/server.ts`: app Express (helmet, compression, CORS, rate limit, estáticos, SPA fallback, shutdown)
- `src/imoveis.ts`: pipeline de coleta, cache por site, normalização, filtro e ordenação
- `src/query.ts`: parsing e quantização dos filtros
- `src/sites/`: um provider por imobiliária/portal, registrado em `src/sites/index.ts`; parsers compartilhados em `src/sites/platforms/`
- `src/infra/`: Chromium compartilhado (`browser.ts`), Redis, cache de sites, rate limit e single-flight
- `client/`: frontend React/Vite com componentes em `src/components/` e hooks em `src/hooks/`
- `scripts/`: utilitários (saúde de scrapers, anunciantes, geração de screenshots)
- `__tests__/`: testes Jest do backend e providers

## Licença

MIT
