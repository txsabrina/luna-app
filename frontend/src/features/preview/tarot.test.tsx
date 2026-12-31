import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import guidedContent from '../../../../backend/src/main/resources/content/tarot/guided-observar.v1.json';

const disabledPractice = { enabled: false, version: 1, instructions: '', variants: [] };
const response = (data: unknown) => ({ ok: true, json: async () => data });

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(disabledPractice)));
});

function open(path: string) {
  window.history.replaceState({}, '', path);
  return render(<App />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState({}, '', '/');
});

describe('Cursos e módulos locais de Tarô', () => {
  it.each(['/preview/taro', '/preview/taro/cartas-e-fundamentos'])('mantém a navegação local em %s sem API', path => {
    const fetch = vi.fn().mockRejectedValue(new Error('Offline'));
    vi.stubGlobal('fetch', fetch);
    open(path);
    if (path === '/preview/taro') {
      expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/v1/guided/tarot/observar', expect.any(Object));
      expect(screen.getByRole('link', { name: 'Ver módulos' })).toBeTruthy();
    } else expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Luna — Início' }).getAttribute('href')).toBe('/preview');
    const nav = screen.getByRole('navigation');
    expect(within(nav).getByRole('link', { name: 'Trilhas' }).getAttribute('aria-current')).toBe('page');
    expect(within(nav).getByRole('link', { name: 'Início' }).getAttribute('aria-current')).toBeNull();
  });

  it('apresenta quatro cursos, somente fundamentos com destino local', () => {
    open('/preview/taro');
    const planned = within(screen.getByRole('region', { name: 'Cursos em preparação' }));
    expect(planned.getAllByRole('listitem')).toHaveLength(3);
    for (const name of ['Cartas e fundamentos', 'Inversões', 'Combinações', 'Correspondências']) {
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    }
    expect(screen.getByRole('link', { name: 'Ver módulos' }).getAttribute('href'))
      .toBe('/preview/taro/cartas-e-fundamentos');
    expect(planned.getAllByText('Em preparação')).toHaveLength(3);
    expect(planned.queryByRole('link')).toBeNull();
    expect(screen.getByText('4 cursos planejados')).toBeTruthy();
    expect(screen.queryByText(/XP|%/)).toBeNull();
  });

  it('apresenta seis módulos e contagens de cartas, sem aulas fictícias', () => {
    open('/preview/taro/cartas-e-fundamentos');
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    for (const name of ['Paus', 'Copas', 'Espadas', 'Ouros']) {
      expect(screen.getByRole('link', { name: `${name} 14 cartas` })).toBeTruthy();
    }
    expect(screen.getByRole('link', { name: 'Arcanos Maiores 22 cartas' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Abrir aula de O Louco' }).getAttribute('href'))
      .toBe('/lessons/fool-first-step');
    expect(screen.queryByText('A aula precisa da API em execução.')).toBeNull();
    expect(screen.getByRole('link', { name: 'Primeiros passos 3 aulas opcionais' }).getAttribute('href'))
      .toBe('/modules/tarot-foundations');
  });

  it('liga Trilhas, cursos e módulos e oferece retornos explícitos', () => {
    let page = open('/preview/trilhas');
    const destination = screen.getByRole('link', { name: 'Explorar os cursos' }).getAttribute('href');
    expect(destination).toBe('/preview/taro');
    expect(screen.getByRole('link', { name: 'Explorar a aula' }).getAttribute('href'))
      .toBe('/lessons/fool-first-step');
    page.unmount();
    page = open(destination!);
    expect(screen.getByRole('link', { name: 'Voltar às trilhas' }).getAttribute('href')).toBe('/preview/trilhas');
    const modules = screen.getByRole('link', { name: 'Ver módulos' }).getAttribute('href');
    page.unmount();
    open(modules!);
    expect(screen.getByRole('link', { name: 'Voltar aos cursos de Tarô' }).getAttribute('href')).toBe('/preview/taro');
  });

  it('mantém imagens, fallback e links acessíveis por teclado', async () => {
    const user = userEvent.setup();
    const { container } = open('/preview/taro');
    const images = container.querySelectorAll('.content-thumbnail img');
    expect(images).toHaveLength(6);
    for (const image of images) {
      expect(image.getAttribute('src')).toMatch(/\.webp$/);
      expect(image.getAttribute('srcset')).toBeTruthy();
    }
    expect(container.querySelector('.content-thumbnail--1')).toBeTruthy();
    fireEvent.error(images[0]);
    expect(screen.getByText('Imagem de O Louco indisponível.')).toBeTruthy();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Ir para o conteúdo' }));
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Voltar às trilhas' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Ver módulos' }));
  });

  it('mantém o catálogo livre durante espera, erro, reenvio e desativação do percurso', async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(response(disabledPractice))
      .mockResolvedValueOnce(response({ ...guidedContent, enabled: true }));
    vi.stubGlobal('fetch', fetch);
    open('/preview/taro');
    const catalog = screen.getByRole('link', { name: 'Ver módulos' });
    expect(screen.getByText('Verificando disponibilidade do percurso…')).toBeTruthy();
    expect(await screen.findByText('Não foi possível verificar o percurso.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Percurso desativado no momento.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Abrir percurso guiado' })).toBeNull();
    fireEvent(window, new Event('focus'));
    expect((await screen.findByRole('link', { name: 'Abrir percurso guiado' })).getAttribute('href')).toBe('/preview/taro/percurso');
    expect(screen.getByRole('link', { name: 'Ver módulos' })).toBe(catalog);
  });

  it('permite recuperar a lista de Primeiros passos e avisa quando ela está vazia', async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce(response({
      id: 'tarot-foundations', title: 'Primeiros passos', parentId: 'tarot-cards-foundations', status: 'AVAILABLE', children: [],
    }));
    vi.stubGlobal('fetch', fetch);
    open('/modules/tarot-foundations');
    expect(screen.getByText('Carregando as aulas…')).toBeTruthy();
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Nenhuma aula nesta lista no momento.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Voltar ao curso' }).getAttribute('href')).toBe('/preview/taro/cartas-e-fundamentos');
  });
});
