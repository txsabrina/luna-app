import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../../App';
import userEvent from '@testing-library/user-event';
import lessonDocument from '../../../../backend/src/main/resources/content/tarot/fool-first-step.v1.json';

const foolLesson = lessonDocument.lesson;
const progressKey = `luna:study-progress:${foolLesson.id}`;
const foolProgress = {
  storageVersion: 1, lessonId: foolLesson.id, contentVersion: foolLesson.contentVersion,
  stepId: foolLesson.steps[4].id, traversed: foolLesson.steps.slice(0, 4).map(step => step.id), ending: 'open',
};

function open(path: string) {
  window.history.replaceState({}, '', path);
  return render(<App />);
}
afterEach(() => {
  cleanup();
  localStorage.removeItem(progressKey);
  vi.unstubAllGlobals();
  window.history.replaceState({}, '', '/');
});

describe('Biblioteca e Perfil', () => {
  it('oferece cinco grupos e atalhos públicos para cartas sem consultar aulas', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    open('/preview/biblioteca');
    expect(within(screen.getByRole('region', { name: 'Grupos de cartas' })).getAllByRole('link')).toHaveLength(5);
    const cards = within(screen.getByRole('region', { name: 'Atalhos para cartas' }));
    expect(cards.getByRole('link', { name: /O Louco/ }).getAttribute('href')).toBe('/preview/biblioteca/cartas/major-00-fool');
    expect(cards.getByRole('link', { name: /O Mago/ }).getAttribute('href')).toBe('/preview/biblioteca/cartas/major-01-magician');
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    [null, 'Conhecer O Louco'],
    ['{', 'Conhecer O Louco'],
    [JSON.stringify({ ...foolProgress, ending: 'completed', contentVersion: 1 }), 'Abrir O Louco'],
  ])('não atribui progresso a dados ausentes ou incompatíveis (%s)', (raw, action) => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    if (raw !== null) localStorage.setItem(progressKey, raw);
    open('/preview/perfil');
    expect(screen.getByRole('status').textContent).toBe('Nenhum progresso confirmado neste navegador.');
    expect(screen.getByRole('link', { name: action }).getAttribute('href')).toBe('/lessons/fool-first-step');
    expect(localStorage.getItem(progressKey)).toBe(raw);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    [foolProgress, 'Etapa 5 de 20 · Investigar', 'Retomar O Louco'],
    [{ ...foolProgress, stepId: 'ignorada', ending: 'completed' }, 'Há etapas percorridas, mas não foi possível confirmar onde você parou.', 'Retomar O Louco'],
    [{ ...foolProgress, traversed: foolLesson.steps.map(step => step.id), ending: 'completed' }, 'Aula concluída neste navegador.', 'Revisitar O Louco'],
  ])('mostra somente o que a aula valida no registro', async (progress, message, action) => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => foolLesson });
    vi.stubGlobal('fetch', fetch);
    const raw = JSON.stringify(progress);
    localStorage.setItem(progressKey, raw);
    open('/preview/perfil');
    expect(screen.getByRole('status').textContent).toBe('Conferindo o progresso…');
    expect(await screen.findByText(message)).toBeTruthy();
    expect(screen.getByRole('link', { name: action }).getAttribute('href')).toBe('/lessons/fool-first-step');
    expect(localStorage.getItem(progressKey)).toBe(raw);
  });

  it('oculta avanço se a consulta falhar e permite verificar de novo', async () => {
    const raw = JSON.stringify(foolProgress);
    localStorage.setItem(progressKey, raw);
    const fetch = vi.fn().mockRejectedValueOnce(new Error('API indisponível'))
      .mockResolvedValue({ ok: true, json: async () => foolLesson });
    vi.stubGlobal('fetch', fetch);
    open('/preview/perfil');
    expect(await screen.findByText('Não foi possível conferir o progresso agora.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Retomar O Louco' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('link', { name: 'Retomar O Louco' })).toBeTruthy();
    expect(localStorage.getItem(progressKey)).toBe(raw);
  });
});

describe('Preview local isolada', () => {
  it.each(['/preview', '/preview/trilhas'])('abre %s sem chamar API', path => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    open(path);
    expect(screen.getByRole('main')).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.queryByText('Carregando as trilhas…')).toBeNull();
    expect(screen.getByRole('link', { name: path === '/preview' ? 'Conhecer O Louco' : 'Explorar a aula' }).getAttribute('href'))
      .toBe('/lessons/fool-first-step');
    expect(screen.queryByText('A aula precisa da API em execução.')).toBeNull();
  });

  it('home segue a tela 04 com os assets aprovados e estados verdadeiros', () => {
    const { container } = open('/preview');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Uma descoberta de cada vez.');
    expect(screen.getByText('Aula disponível')).toBeTruthy();
    const sources = Array.from(container.querySelectorAll('img')).map(image => image.getAttribute('src'));
    expect(sources[0]).toBe('/assets/lume/lume-home-approved.png');
    expect(sources[1]).toBe('/assets/tarot/optimized/major-00-fool-320.webp');
    for (const name of ['tarot', 'numerology', 'patterns']) {
      expect(sources.filter(src => src === `/assets/preview/${name}-medallion.png`)).toHaveLength(1);
      expect(container.querySelector(`.bh-destinations img[src="/assets/destinations/${name}-approved.png"]`)).toBeTruthy();
      expect(container.querySelector(`.bh-trails img[src="/assets/preview/${name}-medallion.png"]`)).toBeTruthy();
    }
    expect(screen.queryByText(/Retomar|Exemplo|conquistas/i)).toBeNull();
    expect(screen.getByRole('link', { name: 'Tarô' }).getAttribute('href')).toBe('/preview/taro');
    expect(screen.getByRole('link', { name: 'Padrões' }).getAttribute('href'))
      .toBe('/preview/trilhas#patterns');
    expect(screen.queryByText('Lume, sua companheira de estudos.')).toBeNull();
    const main = screen.getByRole('main');
    const greeting = screen.getByRole('region', { name: 'Mensagem da Lume' });
    const activity = screen.getByRole('region', { name: 'Aula de O Louco' });
    const trails = screen.getByRole('navigation', { name: 'Trilhas de conhecimento' });
    const destinations = screen.getByRole('region', { name: 'Destinações' });
    expect([...main.children]).toEqual([greeting, activity, trails, destinations]);
    expect(within(destinations).getAllByText('Planejamento')).toHaveLength(3);
    for (const count of [4, 6, 14]) expect(within(destinations).getByText(`${count} cursos`)).toBeTruthy();
    expect(within(destinations).getAllByRole('link')).toHaveLength(1);
    expect(within(destinations).getByRole('group', { name: /Numerologia: 6 cursos planejados, em preparação/ })).toBeTruthy();
    expect(within(destinations).getByRole('group', { name: /Padrões: 14 cursos planejados, em preparação/ })).toBeTruthy();
    expect(within(destinations).getByRole('link', { name: /Tarô: 4 cursos planejados/ }).getAttribute('href')).toBe('/preview/taro');
    expect(screen.queryByRole('button', { name: /notifica/i })).toBeNull();
  });

  it('trilhas distinguem planejamento e disponibilidade somente da prévia', () => {
    open('/preview/trilhas');
    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(3);
    expect(within(cards[2]).getByRole('heading', { name: 'Padrões e autoconhecimento' })).toBeTruthy();
    expect(within(cards[0]).getByRole('link', { name: 'Explorar os cursos' })).toBeTruthy();
    expect(within(cards[0]).getByRole('link', { name: 'Explorar a aula' })).toBeTruthy();
    for (const card of cards.slice(1)) {
      expect(within(card).getByText('Em preparação')).toBeTruthy();
      expect(within(card).queryByRole('link')).toBeNull();
    }
  });

  it('links entre Início e Trilhas correspondem às rotas e indicam página ativa', () => {
    const home = open('/preview');
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(within(nav).getByRole('link', { name: 'Início' }).getAttribute('aria-current')).toBe('page');
    const destination = within(nav).getByRole('link', { name: 'Trilhas' }).getAttribute('href');
    home.unmount();
    const trails = open(destination!);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Trilhas');
    const nextNav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(within(nextNav).getByRole('link', { name: 'Trilhas' }).getAttribute('aria-current')).toBe('page');
    expect(within(nextNav).getByRole('link', { name: 'Início' }).getAttribute('href')).toBe('/preview');
    const libraryHref = within(nextNav).getByRole('link', { name: 'Biblioteca' }).getAttribute('href')!;
    const profileHref = within(nextNav).getByRole('link', { name: 'Perfil' }).getAttribute('href')!;
    trails.unmount();
    const library = open(libraryHref);
    expect(screen.getByRole('link', { name: 'Arcanos Maiores 22 cartas' }).getAttribute('href')).toBe('/preview/biblioteca/modulos/major-arcana');
    expect(screen.getByRole('link', { name: 'Biblioteca' }).getAttribute('aria-current')).toBe('page');
    library.unmount();
    open(profileHref);
    expect(screen.getByRole('heading', { name: 'Meu estudo' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Perfil' }).getAttribute('aria-current')).toBe('page');
  });

  it('falha de ilustração mantém fallback e ações', () => {
    const { container } = open('/preview');
    for (const image of container.querySelectorAll('img')) fireEvent.error(image);
    expect(screen.getByText('Ilustração de Lume indisponível.')).toBeTruthy();
    expect(screen.getByText('Imagem de O Louco indisponível.')).toBeTruthy();
    expect(screen.getAllByRole('status')).toHaveLength(8);
    expect(screen.getByRole('link', { name: 'Conhecer O Louco' }).getAttribute('href')).toBe('/lessons/fool-first-step');
    expect(screen.getByRole('heading', { name: 'Destinações' })).toBeTruthy();
  });

  it('oferece acesso por teclado e navegação sem ações vazias', async () => {
    open('/preview');
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Ir para o conteúdo' }));
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Luna — Início' }));
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Conhecer O Louco' }));
    expect(document.activeElement?.getAttribute('aria-describedby')).toBeNull();
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(within(nav).getAllByRole('link')).toHaveLength(4);
    expect(nav.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(4);
    expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it.each(['/preview/trilhas', '/preview/taro', '/preview/taro/cartas-e-fundamentos',
    '/preview/taro/cartas-e-fundamentos/modulos/major-arcana', '/preview/taro/cartas/major-00-fool'])(
    'usa o shell compartilhado em %s', path => {
      const { container } = open(path);
      expect(container.querySelector('.board-home')).toBeNull();
      expect(container.querySelector('.content-shell')).toBeTruthy();
      expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeTruthy();
    });

  it('acesso remoto continua usando API e mostra erro sem simulação', async () => {
    const fetch = vi.fn().mockRejectedValue(new Error('API indisponível'));
    vi.stubGlobal('fetch', fetch);
    open('/lessons/fool-first-step');
    expect((await screen.findByRole('alert')).textContent).toContain('API indisponível');
    expect(fetch).toHaveBeenCalledWith('/api/v1/lessons/fool-first-step', expect.anything());
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy();
    expect(screen.queryByText('Prévia visual')).toBeNull();
  });
});


describe('Navegação remota no shell compartilhado', () => {
  it.each([
    ['courses', 'tarot-cards-foundations', 'Cartas e fundamentos', 'major-arcana', 'Arcanos Maiores', 'modules'],
    ['modules', 'major-arcana', 'Arcanos Maiores', 'fool-first-step', 'O Louco', 'lessons'],
  ])('preserva dados e destino de %s', async (section, id, title, childId, childTitle, next) => {
    const fetch = vi.fn().mockResolvedValue({ok:true, json:async()=>({id,title,status:'PREVIEW',parentId:'tarot',children:[{id:childId,title:childTitle,status:'PREVIEW'}]})});
    vi.stubGlobal('fetch',fetch);
    const {container}=open('/'+section+'/'+id);
    expect(screen.getByRole('status').textContent).toContain('Carregando');
    expect(await screen.findByRole('heading',{name:title,level:1})).toBeTruthy();
    expect(screen.getByRole('link',{name:childTitle}).getAttribute('href')).toBe('/'+next+'/'+childId);
    expect(fetch).toHaveBeenCalledWith('/api/v1/'+section+'/'+id,expect.objectContaining({method:'GET'}));
    expect(container.querySelector('.content-shell')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeTruthy();
    const quiet=screen.getByRole('checkbox');
    await userEvent.click(quiet);
    expect(quiet).toHaveProperty('checked',true);
  });
  it('mantém erro e recuperação remotos sem dados simulados',async()=>{
    const fetch=vi.fn().mockRejectedValue(new Error('API indisponível'));
    vi.stubGlobal('fetch',fetch);
    const {container}=open('/courses/tarot-cards-foundations');
    expect((await screen.findByRole('alert')).textContent).toContain('API indisponível');
    await userEvent.click(screen.getByRole('button',{name:'Tentar novamente'}));
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(container.querySelector('.content-shell')).toBeTruthy();
  });
});
