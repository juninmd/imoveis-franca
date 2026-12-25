import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import type { ImoveisQuery } from './api';

const imovel = (titulo: string, endereco: string) => ({
  titulo, endereco, valor: 500000, area: 100, areaTotal: 100, quartos: 3, banheiros: 2, vagas: 2,
  link: `https://exemplo.test/${titulo}`, precoPorMetro: 5000, imagens: [], site: 'exemplo.test',
});

const api = vi.hoisted(() => ({ fetchImoveis: vi.fn(), fetchSites: vi.fn() }));
vi.mock('./api', () => api);
vi.mock('react-virtuoso', () => ({
  VirtuosoGrid: ({ totalCount, itemContent }: { totalCount: number; itemContent: (index: number) => React.ReactNode }) => (
    <div>{Array.from({ length: totalCount }, (_, index) => <div key={index}>{itemContent(index)}</div>)}</div>
  ),
}));

window.scrollTo = vi.fn();

const all = [imovel('Casa A', 'CENTRO'), imovel('Casa B', 'JARDIM AURORA'), imovel('Casa C', 'VILA IPE')];
const sidebar = () => within(screen.getByRole('complementary'));
const option = (name: string) => sidebar().getByRole('button', { name });
const debounce = () => new Promise(resolve => setTimeout(resolve, 700));

describe('neighborhood filter', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    localStorage.clear();
    api.fetchSites.mockResolvedValue([]);
    // Mesmo contrato do servidor: com `address`, so voltam anuncios daqueles bairros.
    api.fetchImoveis.mockImplementation(async ({ address }: ImoveisQuery) =>
      all.filter(item => !(address as string[])?.length || (address as string[]).includes(item.endereco)));
  });

  it('keeps offering the other neighborhoods so more than one can be picked', async () => {
    render(<App />);
    await screen.findByText('Casa A');
    await waitFor(() => option('CENTRO'));

    fireEvent.click(option('CENTRO'));
    await debounce();
    await waitFor(() => expect(screen.queryByText('Casa B')).not.toBeInTheDocument());
    expect(screen.getByText('Casa A')).toBeInTheDocument();

    fireEvent.click(option('JARDIM AURORA'));
    await debounce();
    await screen.findByText('Casa B');
    expect(screen.getByText('Casa A')).toBeInTheDocument();
    expect(screen.queryByText('Casa C')).not.toBeInTheDocument();
  });

  it('offers every neighborhood when a shared link already filters by one', async () => {
    window.history.replaceState(null, '', '/?address=VILA+IPE');
    render(<App />);
    await screen.findByText('Casa C');

    await waitFor(() => option('CENTRO'));
    expect(screen.queryByText('Casa A')).not.toBeInTheDocument();
  });
});
