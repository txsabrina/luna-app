import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../../App';
import { foolLessonPath, foolReviewPath } from './contracts';
import type { Lesson } from './contracts';
import { readingComment, readingExample, revealComment } from './foolReviewContent';
import { resolveStudyProgress, writeStudyProgress } from './studyProgress';
import lessonDocument from '../../../../backend/src/main/resources/content/tarot/fool-first-step.v1.json';

const lesson = lessonDocument.lesson as Lesson;
const key = `luna:study-progress:${lesson.id}`;
const startPath = window.location.pathname;

function completedProgress() {
  return { ...resolveStudyProgress(lesson, null), stepId: lesson.steps[8].id,
    ending: 'completed' as const, traversed: lesson.steps.map(step => step.id) };
}

function open(path: string) {
  window.history.replaceState(null, '', path);
  return render(<App />);
}

function button(name: string) {
  return screen.getByRole('button', { name });
}

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => lesson }));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  writeStudyProgress(null);
  window.history.replaceState(null, '', startPath);
});

it('mantém Conhecer e Retomar sem revisão e oferece as duas ações independentes após conclusão válida', async () => {
  const first = open('/preview');
  expect(screen.getByRole('link', { name: 'Conhecer O Louco' })).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Revisar O Louco' })).toBeNull();
  first.unmount();

  writeStudyProgress({ ...completedProgress(), ending: 'partial' });
  const partial = open('/preview');
  expect(await screen.findByText('Etapa 9 de 20 · Investigar')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Retomar O Louco' })).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Revisar O Louco' })).toBeNull();
  partial.unmount();

  writeStudyProgress(completedProgress());
  open('/preview');
  const review = await screen.findByRole('link', { name: 'Revisar O Louco' });
  const revisit = screen.getByRole('link', { name: 'Revisitar O Louco' });
  expect(review.getAttribute('href')).toBe(foolReviewPath);
  expect(revisit.getAttribute('href')).toBe(foolLessonPath);
  expect(review.parentElement).toBe(revisit.parentElement);
});

it('nega acesso direto e não cria progresso nem carrega a aula sem conclusão', () => {
  open(foolReviewPath);
  expect(screen.getByText('Conclua a aula de O Louco para abrir a revisão.')).toBeTruthy();
  expect(screen.getAllByRole('link', { name: 'Voltar ao início' }).every(link => link.getAttribute('href') === '/preview')).toBe(true);
  expect(localStorage.getItem(key)).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

it('nega acesso se as etapas salvas não comprovarem conclusão', async () => {
  writeStudyProgress({ ...completedProgress(), traversed: lesson.steps.slice(1).map(step => step.id).concat('etapa-inválida') });
  const before = localStorage.getItem(key);
  open(foolReviewPath);
  expect(await screen.findByText('Conclua a aula de O Louco para abrir a revisão.')).toBeTruthy();
  expect(localStorage.getItem(key)).toBe(before);
});

it('distingue falha de carregamento e recupera a revisão sem gravar progresso', async () => {
  writeStudyProgress(completedProgress());
  const before = localStorage.getItem(key);
  vi.mocked(fetch).mockRejectedValueOnce(new Error('Serviço indisponível'));
  open(foolReviewPath);
  expect(screen.getByRole('status').textContent).toBe('Carregando a revisão…');
  expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível carregar a revisão.');
  fireEvent.click(button('Tentar novamente'));
  expect(await screen.findByRole('heading', { name: 'Lembrar antes de olhar' })).toBeTruthy();
  expect(localStorage.getItem(key)).toBe(before);
});

it.each(['A figura em movimento', 'A trouxa'])('permite continuar com %s e consultar a ficha sem escrever progresso', async option => {
  writeStudyProgress(completedProgress());
  const before = localStorage.getItem(key);
  const write = vi.spyOn(Storage.prototype, 'setItem');
  const view = open(foolReviewPath);
  await screen.findByRole('heading', { name: 'Lembrar antes de olhar' });
  expect(screen.queryByRole('button', { name: 'Ampliar carta' })).toBeNull();
  expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled();
  fireEvent.click(button('Revelar a carta'));
  expect(button('Ampliar carta')).toBeTruthy();
  expect(screen.getByText(revealComment)).toBeTruthy();
  fireEvent.click(button('Continuar'));
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Uma imagem, duas leituras' }));
  expect(HTMLElement.prototype.scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'instant', block: 'start' });
  expect(button('Ver comentário')).toHaveProperty('disabled', true);
  fireEvent.click(screen.getByRole('radio', { name: new RegExp(option) }));
  fireEvent.click(button('Ver comentário'));
  expect(screen.getByText(readingComment)).toBeTruthy();
  fireEvent.click(button('Continuar'));
  expect(screen.getByText('Atividade 3 de 3')).toBeTruthy();
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.getByText(readingExample).closest('details')?.open).toBe(false);
  fireEvent.click(button('Consultar a ficha de O Louco'));
  const summary = lesson.steps.at(-1)!;
  expect(screen.getByRole('heading', { name: summary.title })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Núcleo' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Encerrar a aula' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Recomeçar do início' })).toBeNull();
  expect(localStorage.getItem(key)).toBe(before);
  fireEvent.click(button('Voltar à atividade'));
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Construir uma leitura sua' }));
  view.unmount();
  const home = open('/preview');
  await screen.findByRole('link', { name: 'Revisar O Louco' });
  expect(localStorage.getItem(key)).toBe(before);
  home.unmount();
  open(foolReviewPath);
  await screen.findByRole('heading', { name: 'Lembrar antes de olhar' });
  expect(localStorage.getItem(key)).toBe(before);
  expect(write).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(vi.mocked(fetch).mock.calls.every(([, options]) => options?.method === 'GET')).toBe(true);
});

it('oferece revisão somente ao encerrar o percurso completo e preserva o registro ao voltar pelo navegador', async () => {
  const progress = completedProgress();
  writeStudyProgress({ ...progress, ending: 'partial', stepId: progress.traversed[19], traversed: progress.traversed.slice(0, 19) });
  open(foolLessonPath);
  await screen.findByRole('heading', { name: 'Sua ficha de O Louco' });
  fireEvent.click(button('Encerrar a aula'));
  const before = localStorage.getItem(key);
  const write = vi.spyOn(Storage.prototype, 'setItem');
  fireEvent.click(button('Revisar O Louco'));
  expect(window.location.pathname).toBe(foolReviewPath);
  expect(screen.getByRole('heading', { name: 'Lembrar antes de olhar' })).toBeTruthy();
  await act(async () => {
    const popped = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }));
    window.history.back();
    await popped;
  });
  expect(screen.getByRole('heading', { name: 'O Louco concluído' })).toBeTruthy();
  expect(write).not.toHaveBeenCalled();
  expect(localStorage.getItem(key)).toBe(before);
});

it('permite abrir a revisão pelo encerramento completo mesmo se a gravação estiver bloqueada', async () => {
  const progress = completedProgress();
  writeStudyProgress({ ...progress, ending: 'open', stepId: progress.traversed[19], traversed: progress.traversed.slice(0, 19) });
  const before = localStorage.getItem(key);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Bloqueado'); });
  open(foolLessonPath);
  await screen.findByRole('heading', { name: 'Sua ficha de O Louco' });
  fireEvent.click(button('Encerrar a aula'));
  fireEvent.click(button('Revisar O Louco'));
  expect(screen.getByRole('heading', { name: 'Lembrar antes de olhar' })).toBeTruthy();
  expect(localStorage.getItem(key)).toBe(before);
});

it('não oferece revisão no encerramento parcial', async () => {
  const progress = completedProgress();
  writeStudyProgress({ ...progress, ending: 'open', stepId: progress.traversed[19], traversed: [] });
  open(foolLessonPath);
  await screen.findByRole('heading', { name: 'Sua ficha de O Louco' });
  fireEvent.click(button('Encerrar a aula'));
  expect(screen.getByRole('heading', { name: 'Encerramento parcial' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Revisar O Louco' })).toBeNull();
  const before = localStorage.getItem(key);
  fireEvent.click(button('Voltar ao mapa'));
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Mapa da aula' }));
  expect(localStorage.getItem(key)).toBe(before);
});
