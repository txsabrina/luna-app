import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { GuidedTarot } from './GuidedTarot';
import { guidedPath } from './guidedApi';
import content from '../../../../backend/src/main/resources/content/tarot/guided-observar.v1.json';

const practice = { ...content, enabled: true };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function openInterpret(data: typeof practice, open = vi.fn()) {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => data });
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('indexedDB', { open });
  render(<GuidedTarot path={`${guidedPath}/interpretar`} />);
  return fetch;
}

it('não consulta a aula nem o armazenamento se o percurso estiver desativado', async () => {
  const open = vi.fn();
  const fetch = openInterpret({ ...practice, enabled: false, variants: [] }, open);
  expect(await screen.findByText('Percurso indisponível.')).toBeTruthy();
  expect(screen.getByRole('link', { name: /Voltar à trilha de Tarô/ }).getAttribute('href')).toBe('/preview/taro');
  expect(open).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('não presume primeiro acesso se o armazenamento estiver inacessível', async () => {
  const fetch = openInterpret(practice, vi.fn(() => { throw new Error('DB indisponível'); }));
  expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível carregar o percurso ou ler seu progresso.');
  expect(screen.getByRole('link', { name: 'Consultar cartas livremente' })).toBeTruthy();
  expect(screen.queryByText('Fechada · Prévia')).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});
