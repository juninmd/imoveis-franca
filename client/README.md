# Frontend — Imóveis Franca

Aplicação React 19 + TypeScript 6 + Vite 8 (Tailwind CSS 4 e `@juninmd/sonido`) para buscar
imóveis em Franca/SP consumindo a API Express do repositório.

## Comandos

```bash
pnpm install

# Desenvolvimento em http://localhost:5173 (proxy de /api e /healthz para :3000)
pnpm run dev

# Build de produção em client/dist
pnpm run build

# Preview do build
pnpm run preview

# Lint e testes (Vitest + Testing Library, com cobertura)
pnpm run lint
pnpm run test:coverage
```

Os testes de cobertura cobrem `FilterSidebar`, `HeroSearch` e `PropertyCard` com thresholds
em `vite.config.ts`.

## Estrutura

- `src/Home.tsx`: composição da busca, estado da URL (`useSearchState`), favoritos (`useFavorites`), grade/lista com `VirtuosoGrid`
- `src/components/`: filtros, hero de busca, cards, galeria acessível, toast e estados vazios/carregamento
- `src/hooks/`: estado de busca sincronizado com a URL e favoritos persistidos em `localStorage`
- `src/api.ts`: cliente Axios para `/api/imoveis` e `/api/sites`
- `src/sortImoveis.ts`: ordenação por preço, área e preço por m² (valores desconhecidos vão ao fim)

## Requisitos do servidor

Durante `pnpm run dev`, o Vite faz proxy de `/api` e `/healthz` para `http://localhost:3000`;
suba o backend com `pnpm start` (na raiz do repositório) para ver dados reais.
