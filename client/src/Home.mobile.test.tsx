import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

const imovel = (titulo: string) => ({
  titulo, endereco: 'CENTRO', valor: 500000, area: 100, areaTotal: 100, quartos: 3, banheiros: 2, vagas: 2,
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

// jsdom não calcula layout: aqui valem as classes que decidem o que aparece em cada largura.
describe('results toolbar on small screens', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    localStorage.clear();
    api.fetchSites.mockResolvedValue([]);
    api.fetchImoveis.mockResolvedValue([imovel('Casa A'), imovel('Casa B')]);
  });

  it('drops the grid/list switch below md, where both views draw the same card', async () => {
    render(<App />);
    await screen.findByText('Casa A');

    expect(screen.getByRole('tablist', { name: 'Modo de visualização' }).closest('.hidden')).toHaveClass('md:block');
    expect(screen.getByRole('combobox', { name: 'Ordenar resultados' }).closest('.hidden')).toBeNull();
  });

  it('says what the number counts, in singular and plural', async () => {
    const { unmount } = render(<App />);
    await screen.findByText('Casa A');
    expect(screen.getByRole('heading', { name: /^2 imóveis/ })).toBeInTheDocument();
    unmount();

    // Outra finalidade: o cache do React Query é do módulo e guardaria a lista anterior.
    window.history.replaceState(null, '', '/?tipo=aluguel');
    api.fetchImoveis.mockResolvedValue([imovel('Casa A')]);
    render(<App />);
    await screen.findByText('Casa A');
    expect(screen.getByRole('heading', { name: /^1 imóvel\b/ })).toBeInTheDocument();
  });

  it('opens an opaque filter panel with the floating buttons behind its backdrop', async () => {
    render(<App />);
    await screen.findByText('Casa A');
    Object.defineProperty(window, 'scrollY', { value: 900, configurable: true });
    fireEvent.scroll(window);
    const floating = await screen.findAllByRole('button', { name: 'Voltar ao topo' });
    fireEvent.click(screen.getByRole('button', { name: /abrir filtros/i }));

    expect(screen.getByRole('complementary')).toHaveClass('bg-white', 'dark:bg-gray-800');
    for (const button of floating) expect(button).toHaveClass('z-30');
  });
});
