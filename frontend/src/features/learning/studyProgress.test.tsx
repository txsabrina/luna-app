import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { BoardHome } from '../preview/BoardHome';
import { LearningPage } from './LearningPage';
import { LessonPlayer } from './LessonPlayer';
import type { Lesson } from './contracts';
import { readStudyProgress, resolveStudyProgress, writeStudyProgress } from './studyProgress';
import lessonDocument from '../../../../backend/src/main/resources/content/tarot/fool-first-step.v1.json';
import magicianDocument from '../../../../backend/src/main/resources/content/tarot/magician-intention-to-action.v1.json';
import moonDocument from '../../../../backend/src/main/resources/content/tarot/moon-walking-through-uncertainty.v1.json';

const lesson = lessonDocument.lesson as Lesson;
const href = '/lessons/fool-first-step';
const progressKey = `luna:study-progress:${lesson.id}`;
const magician = magicianDocument.lesson as Lesson;
const moon = moonDocument.lesson as Lesson;

function clickButton(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function jump(index: number) {
  clickButton('Mapa da aula');
  fireEvent.click(screen.getByRole('button', { name: lesson.steps[index].title }));
}

function seedProgress(index: number) {
  writeStudyProgress({ ...resolveStudyProgress(lesson, null), stepId: lesson.steps[index].id });
}

function mockLessonRequest() {
  return vi.fn().mockResolvedValue({ ok: true, json: async () => lesson });
}

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  writeStudyProgress(null);
  writeStudyProgress(null, magician.id);
  writeStudyProgress(null, moon.id);
  localStorage.removeItem('unrelated-luna-data');
});

it('retoma o exercício sem resposta, mapa aberto ou rolagem e mantém o percurso parcial após saltos', async () => {
  const fetch = mockLessonRequest();
  vi.stubGlobal('fetch', fetch);
  const home = render(<BoardHome />);
  expect(screen.getByRole('link', { name: 'Conhecer O Louco' }).getAttribute('href')).toBe(href);
  expect(fetch).not.toHaveBeenCalled();
  home.unmount();

  const view = render(<LessonPlayer lesson={lesson} />);
  const first = lesson.steps[0];
  if (first.type !== 'explanation') throw new Error('Etapa inicial inesperada');
  clickButton(first.cta);
  jump(3);
  fireEvent.click(screen.getAllByRole('radio')[0]);
  view.unmount();

  const resumedHome = render(<BoardHome />);
  expect(screen.getByRole('link', { name: 'Retomar O Louco' }).getAttribute('href')).toBe(href);
  expect(await screen.findByText('Etapa 4 de 20 · Conhecer')).toBeTruthy();
  resumedHome.unmount();

  vi.mocked(HTMLElement.prototype.scrollIntoView).mockClear();
  const resumed = render(<LessonPlayer lesson={lesson} />);
  expect(screen.getByRole('heading', { name: lesson.steps[3].title })).toBeTruthy();
  expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
  expect(screen.getByRole('button', { name: 'Conferir' })).toHaveProperty('disabled', true);
  expect(screen.getByRole('button', { name: 'Mapa da aula' }).getAttribute('aria-expanded')).toBe('false');
  expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled();
  clickButton('Etapa anterior');
  expect(readStudyProgress()?.stepId).toBe(lesson.steps[2].id);
  jump(19);
  clickButton('Encerrar a aula');
  expect(readStudyProgress()).toMatchObject({ ending: 'partial', stepId: lesson.steps[19].id,
    traversed: [first.id, lesson.steps[19].id] });
  resumed.unmount();

  render(<BoardHome />);
  expect(screen.queryByRole('link', { name: 'Revisitar O Louco' })).toBeNull();
  expect(await screen.findByText('Etapa 20 de 20 · Praticar e consolidar')).toBeTruthy();
});

it('mostra Revisitar para uma aula concluída e abre a primeira etapa sem apagar o percurso', async () => {
  const traversed = lesson.steps.map(step => step.id);
  writeStudyProgress({ ...resolveStudyProgress(lesson, null), stepId: traversed.at(-1)!, traversed, ending: 'completed' });
  vi.stubGlobal('fetch', mockLessonRequest());
  const home = render(<BoardHome />);
  expect(screen.getByRole('link', { name: 'Revisitar O Louco' }).getAttribute('href')).toBe(href);
  home.unmount();
  render(<LearningPage path={href} />);
  expect(await screen.findByText('Etapa 1 de 20 · Conhecer')).toBeTruthy();
  expect(readStudyProgress()).toMatchObject({ ending: 'completed', traversed });
});

it('mantém avaliação e progresso no cancelar e, ao confirmar, apaga só esta aula sem regenerar o progresso', async () => {
  seedProgress(3);
  localStorage.setItem('unrelated-luna-data', 'preservado');
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() => new Promise(() => {}));
  vi.stubGlobal('fetch', fetch);
  const view = render(<LessonPlayer lesson={lesson} />);
  const dialog = view.container.querySelector<HTMLDialogElement>('.lesson-restart-dialog')!;
  dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => dialog.removeAttribute('open');
  fireEvent.click(screen.getAllByRole('radio')[0]);
  clickButton('Conferir');
  const signal = fetch.mock.calls[0][1].signal!;
  const before = readStudyProgress();

  clickButton('Recomeçar do início');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  expect(readStudyProgress()).toEqual(before);
  expect(signal.aborted).toBe(false);

  clickButton('Recomeçar do início');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Recomeçar do início' }));
  expect(signal.aborted).toBe(true);
  expect(screen.getByText('Etapa 1 de 20 · Conhecer')).toBeTruthy();
  expect(readStudyProgress()).toBeNull();
  expect(localStorage.getItem('unrelated-luna-data')).toBe('preservado');
  view.unmount();
  render(<BoardHome />);
  expect(screen.getByRole('link', { name: 'Conhecer O Louco' })).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('não altera o progresso quando o carregamento falha e só migra IDs válidos após retry', async () => {
  const stepId = lesson.steps[5].id;
  writeStudyProgress({ ...resolveStudyProgress(lesson, null), contentVersion: 3, stepId,
    traversed: ['etapa-removida', lesson.steps[0].id], ending: 'completed' });
  const saved = readStudyProgress();
  const fetch = mockLessonRequest().mockRejectedValueOnce(new Error('Sem conexão'));
  vi.stubGlobal('fetch', fetch);

  render(<LearningPage path={href} />);
  expect((await screen.findByRole('alert')).textContent).toContain('Sem conexão');
  expect(readStudyProgress()).toEqual(saved);
  clickButton('Tentar novamente');
  expect(await screen.findByText('Etapa 6 de 20 · Investigar')).toBeTruthy();
  await waitFor(() => expect(readStudyProgress()).toMatchObject({
    contentVersion: 4, stepId, ending: 'open', traversed: [lesson.steps[0].id],
  }));
  expect(resolveStudyProgress(lesson, { ...readStudyProgress()!, stepId: 'etapa-removida' }).stepId).toBe(lesson.steps[0].id);
});

it('ignora JSON corrompido e permite estudar quando o navegador bloqueia a gravação', async () => {
  localStorage.setItem(progressKey, '{');
  const home = render(<BoardHome />);
  expect(screen.getByRole('link', { name: 'Conhecer O Louco' })).toBeTruthy();
  home.unmount();
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Bloqueado'); });
  render(<LessonPlayer lesson={lesson} />);
  expect(screen.getByText('Etapa 1 de 20 · Conhecer')).toBeTruthy();
  expect(await screen.findByText('Não foi possível salvar o progresso neste navegador.')).toBeTruthy();
  jump(5);
  expect(screen.getByText('Etapa 6 de 20 · Investigar')).toBeTruthy();
  expect(screen.queryByText(/Seu progresso fica salvo/)).toBeNull();
});

it('mantém o card de retomada sem inventar a posição quando a API está indisponível', async () => {
  seedProgress(5);
  const fetch = vi.fn().mockRejectedValue(new Error('Sem conexão'));
  vi.stubGlobal('fetch', fetch);
  render(<BoardHome />);
  const link = screen.getByRole('link', { name: 'Retomar O Louco' });
  expect(link.getAttribute('href')).toBe(href);
  expect(within(link).queryByText(/Etapa \d/)).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('preserva a posição e informa a falha quando o navegador impede a limpeza', () => {
  seedProgress(5);
  const saved = readStudyProgress();
  const view = render(<LessonPlayer lesson={lesson} />);
  const dialog = view.container.querySelector<HTMLDialogElement>('.lesson-restart-dialog')!;
  dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => dialog.removeAttribute('open');
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('Bloqueado'); });

  clickButton('Recomeçar do início');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Recomeçar do início' }));
  expect(screen.getByText('Não foi possível apagar o progresso salvo neste navegador.')).toBeTruthy();
  expect(screen.getByText('Etapa 6 de 20 · Investigar')).toBeTruthy();
  expect(readStudyProgress()).toEqual(saved);
});

it('isola duas aulas, preserva a conclusão na revisita e cancela a avaliação ao reiniciar só uma delas', () => {
  seedProgress(5);
  const foolRecord = localStorage.getItem(progressKey);
  const completed = { ...resolveStudyProgress(magician, null), ending: 'completed' as const,
    traversed: magician.steps.map(step => step.id) };
  writeStudyProgress(completed);
  const revisit = render(<LessonPlayer lesson={magician} />);
  expect(screen.getByText('Etapa 1 de 16 · Conhecer')).toBeTruthy();
  clickButton('Olhar a carta');
  expect(readStudyProgress(magician.id)).toMatchObject({ ending: 'completed', stepId: magician.steps[1].id });
  const magicianRecord = readStudyProgress(magician.id);
  revisit.unmount();

  writeStudyProgress({ ...resolveStudyProgress(moon, null), stepId: moon.steps[7].id });
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() => new Promise(() => {}));
  vi.stubGlobal('fetch', fetch);
  const view = render(<LessonPlayer lesson={moon} />);
  const dialog = view.container.querySelector<HTMLDialogElement>('dialog.lesson-restart-dialog')!;
  dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => dialog.removeAttribute('open');
  expect(screen.getByText('Etapa 8 de 15 · Investigar')).toBeTruthy();
  fireEvent.click(screen.getAllByRole('radio')[0]);
  clickButton('Conferir');
  const signal = fetch.mock.calls[0][1].signal!;
  clickButton('Recomeçar do início');
  expect(within(dialog).getByRole('heading').textContent).toContain(moon.title);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  expect(signal.aborted).toBe(false);
  expect(readStudyProgress(moon.id)?.stepId).toBe(moon.steps[7].id);
  clickButton('Recomeçar do início');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Recomeçar do início' }));
  expect(signal.aborted).toBe(true);
  expect(screen.getByText('Etapa 1 de 15 · Conhecer')).toBeTruthy();
  expect(readStudyProgress(moon.id)).toBeNull();
  expect(readStudyProgress(magician.id)).toEqual(magicianRecord);
  expect(localStorage.getItem(progressKey)).toBe(foolRecord);
});
