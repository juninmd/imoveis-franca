<p align="center">
  <img src="./client/public/favicon.svg" alt="Logotipo do Imóveis Franca: três casas em degrau sobre fundo azul" width="104">
</p>

# Imóveis Franca

[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6.svg)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)]()

<div align="center">

**Todos os imóveis à venda e para alugar em Franca-SP, numa busca só.**<br/>
Raspa 122 sites de imobiliárias e portais, junta os anúncios repetidos e devolve tudo numa página rápida e numa API REST.

<a href="#-início-rápido">Início rápido</a> · <a href="#-tour">Tour</a> · <a href="#-api">API</a> · <a href="#-como-funciona">Como funciona</a> · <a href="docs/provedores.md">Provedores</a>

<br/>

<img src=".github/assets/screenshots/home.png" alt="Tela inicial: filtros na lateral, busca por bairro, preço e quartos no topo e os cartões de casas à venda abaixo" width="860" />

</div>

> **Você escolhe comprar ou alugar, filtra e abre o anúncio no site da imobiliária.** Para ver a tela em um minuto, sem Redis e sem raspar nada: `pnpm install && pnpm build && pnpm demo`.

## 💡 Por que

Em Franca cada imobiliária tem o seu site, e procurar casa é abrir dezenas de abas com filtros diferentes. O escopo aqui é pequeno: **achar e comparar anúncios da cidade**. Não há cadastro, contato nem intermediação; cada cartão leva ao anúncio original.

🔎 **Muitas fontes, uma lista.** 162 buscas habilitadas em 122 sites, entre imobiliárias locais, ZAP, VivaReal, OLX, Chaves na Mão e Imovelweb. O mesmo link nunca aparece duas vezes.

⚡ **A resposta não espera o site lento.** Cada site tem o seu cache; quando vence, o último resultado bom vai na hora e a raspagem roda por trás.

🔗 **A busca mora na URL.** Filtros, ordem e modo de exibição sobrevivem ao recarregar e podem ser enviados por link.

🌗 **Boa no celular e no escuro.** Tema pelo sistema ou por botão, favoritos guardados no navegador, e dá para instalar como aplicativo.

## 🖼️ Tour

<table>
<tr>
<td width="50%"><img src=".github/assets/screenshots/resultados-claro.png" alt="Grade de casas à venda com preço, preço por metro quadrado, bairro, quartos, banheiros, vagas e área" /><br/><b>Resultados</b> &ndash; preço, R$/m², bairro e medidas em cada cartão, com troca de foto sem abrir o anúncio.</td>
<td width="50%"><img src=".github/assets/screenshots/resultados-escuro.png" alt="A mesma grade no tema escuro, filtrada por apartamentos" /><br/><b>Tema escuro</b> &ndash; segue o sistema na primeira visita; o botão da barra troca.</td>
</tr>
<tr>
<td colspan="2"><img src=".github/assets/screenshots/lista-aluguel.png" alt="Lista de apartamentos para alugar com o valor por mês" /><br/><b>Alugar, em lista</b> &ndash; valor por mês e uma linha por imóvel, para comparar mais rápido.</td>
</tr>
</table>

<details>
<summary>📱 No celular: busca, resultados e filtros</summary>

| Busca | Resultados | Filtros |
|---|---|---|
| <img src=".github/assets/screenshots/celular-busca.png" alt="Busca no celular, com bairro, valores e quartos em uma coluna" width="260" /> | <img src=".github/assets/screenshots/celular-resultados.png" alt="Resultados no celular, um cartão por linha, com favoritar e compartilhar" width="260" /> | <img src=".github/assets/screenshots/celular-filtros.png" alt="Painel de filtros no celular, com preço, características e áreas" width="260" /> |

</details>

<sub>Prints da aplicação real com `pnpm demo`: imobiliárias, preços e anúncios são inventados e as fotos são ilustrações. Para refazer: `pnpm screenshots`.</sub>

## 🚀 Início rápido

Requer Node.js 22.12 ou mais novo e pnpm 10.

```bash
git clone https://github.com/juninmd/imoveis-franca.git && cd imoveis-franca
pnpm install        # dependências do servidor (o Puppeteer baixa um Chromium)
pnpm build          # instala e gera o front, depois compila o servidor
pnpm demo           # http://localhost:3000 com 96 anúncios inventados, sem Redis e sem rede
```

Com anúncios de verdade, o caminho mais curto é o Docker, que já sobe o Redis:

```bash
docker compose up --build        # http://localhost:3000
```

> [!WARNING]
> `pnpm start` e o Docker raspam **todos** os sites assim que sobem, para aquecer o cache. A primeira busca pode levar minutos, e sem Redis cada busca repete a raspagem. Para mexer na tela, use `pnpm demo`.

## 📡 API

```bash
curl -s 'http://localhost:3000/api/imoveis?tipo=venda&tipoImovel=casa&maxPrice=300000&minBedrooms=2'
```

```json
{ "data": [{ "site": "...", "titulo": "...", "valor": 250000, "area": 95, "quartos": 2, "precoPorMetro": 2632, "link": "https://..." }], "total": 1 }
```

| Rota | Devolve |
|---|---|
| `GET /api/imoveis` | `{ data: Imovel[], total: number }`, do menor para o maior R$/m² |
| `GET /api/sites` | `{ data: string[] }` com os provedores habilitados (cache HTTP de 1 h) |
| `GET /healthz` | `{ status: 'ok' }`, sem depender do Redis |

Filtros de `/api/imoveis`, todos opcionais:

| Parâmetro | Tipo | Observação |
|---|---|---|
| `tipo` | `venda` \| `aluguel` | outros valores são ignorados |
| `minPrice`, `maxPrice` | número | em reais |
| `minArea`, `maxArea`, `minAreaTotal`, `maxAreaTotal` | número | m²; área útil e do terreno |
| `minBedrooms`, `minBathrooms`, `minVacancies` | número | quantidade mínima |
| `address` | texto ou lista | bairro igual ao do anúncio (`CENTRO`); até 30, com 120 caracteres cada |
| `sites` | texto ou lista | nomes de `GET /api/sites`; só esses sites são consultados |
| `tipoImovel` | texto ou lista | `casa`, `apartamento`, `terreno`, `rural`, `comercial`; anúncio sem tipo reconhecido continua na lista |
| `q` | texto | título, descrição, bairro e código, sem diferenciar acento ou caixa (até 100 caracteres) |

Valor inválido é descartado em vez de virar erro, e `0` equivale a não filtrar. As rotas `/api/*` aceitam 60 requisições por minuto por IP; acima disso respondem `429` com `Retry-After`.

## 🧩 Como funciona

```mermaid
flowchart TD
  UI["client/<br/>React + Vite"] -->|"/api/imoveis"| S["server.ts<br/>Express + limite por IP"]
  S --> Q["query.ts<br/>valida os filtros"] --> G["imoveis.ts<br/>generateList"]
  G -->|"uma chave por site"| C[("site-cache.ts<br/>Redis")]
  C -.->|"venceu ou não existe"| F["single-flight.ts<br/>uma raspagem por site"]
  F --> P["sites/*.ts<br/>axios ou Chromium"]
  P --> W(["imobiliárias<br/>e portais"])
  P -->|"grava"| C
  G --> L["limpa, remove repetidos,<br/>filtra e ordena"] --> S
```

- **Fresco por cerca de 1 h**: sai direto do cache. O prazo varia ±10% por site, para não vencerem todos juntos.
- **Vencido há até 24 h**: sai na hora, e o site é raspado de novo em segundo plano.
- **Site fora do ar**: o último resultado bom é mantido e a próxima tentativa espera 5 min. Se veio menos da metade dos anúncios de antes, também conta como falha.
- **Sem Redis**: a API responde do mesmo jeito, só que sem cache.
- **Portais grandes** têm teto de páginas (`maxPages`). ZAP, VivaReal, OLX e Imovelweb usam o Chromium, porque respondem `403` ao `axios`.

## ⚙️ Configuração

| Variável | Para quê | Padrão | Exemplo |
|---|---|---|---|
| `PORT` | porta do servidor | `3000` | `8080` |
| `REDIS_HOST` | endereço do Redis | `redis.databases.svc.cluster.local` | `localhost` |
| `REDIS_PORT` | porta do Redis | `6379` | `6380` |
| `REDIS_PASSWORD` | senha do Redis | vazio | |
| `TRUST_PROXY` | quantos proxies há na frente (inteiro); sem isto, atrás de um ingress todos dividem o mesmo limite por IP | vazio | `1` |

## 🛠️ Desenvolvimento

```bash
pnpm install                  # dependências do servidor
pnpm lint                     # ESLint do servidor e dos scripts
pnpm test                     # Jest: pipeline, cache e parsers dos sites, sem rede
pnpm build                    # client/dist e dist/
pnpm demo                     # aplicação com anúncios inventados (depois do build)
pnpm screenshots              # refaz os prints do README a partir do pnpm demo aberto
pnpm start                    # servidor real: raspa todos os sites ao subir

cd client
pnpm run dev                  # Vite em :5173, com /api apontando para :3000
pnpm run lint                 # ESLint do front
pnpm run test:coverage        # Vitest com cobertura mínima
```

`pnpm screenshots` usa o Chromium do Playwright (`pnpm exec playwright install chromium`) ou o navegador apontado em `CHROME_PATH`.

Para adicionar uma imobiliária: crie `src/sites/<nome>.ts`, um teste em `__tests__/` com um trecho do HTML dela e registre em `src/sites/index.ts`. Antes, veja se a plataforma já tem parser em `src/sites/platforms/` e se o site já foi avaliado em [docs/provedores.md](docs/provedores.md).

## 📚 Documentação

| Documento | O que tem |
|---|---|
| 🔎 [Provedores](docs/provedores.md) | limites de cada portal, como cada imobiliária foi achada, o que foi descartado e por quê |
| 🎨 [Migração para o Sonido](docs/sonido-migration/README.md) | decisões visuais da troca para o design system |
| 🖥️ [Front](client/README.md) | organização do `client/` |
| 🤖 [AGENTS.md](AGENTS.md) | regras para agentes e padrão dos workflows |

## ⚠️ Limitações conhecidas

- O resultado depende do HTML de terceiros: um site que muda de layout para de render até o parser ser ajustado, e a resposta da API não diz quais falharam.
- Anúncio sem preço ("sob consulta") não entra na lista.
- Bairro e tipo são o que cada site escreveu; o mesmo bairro pode aparecer com nomes diferentes.
- A lista vai inteira na resposta, sem paginação.
- O login e os bloqueios dos portais são respeitados: Mercado Livre Imóveis exige conta e ficou de fora, e o Imovelweb entrega só as primeiras páginas.

## 📄 Licença

MIT.
