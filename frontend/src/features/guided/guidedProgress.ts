import { isChoice, isResult, object, questionCount, versionNumber } from './guidedApi';
import type { Choice, Result, Transition } from './guidedApi';

export type Draft = { id: string; version: number; variant: string; choices: Choice[]; cursor: number | 'review'; frozen: boolean; editingReview?: boolean };
type Session = { revision: number; seen: string[]; draft?: Draft; resultId?: string };
export type Progress = { session: Session; result?: Result; unlocked: boolean; invalid: boolean };
type Access = { get: (key: string) => Promise<unknown>; put: (key: string, value: unknown) => void };

async function transaction<T>(mode: IDBTransactionMode, work: (access: Access) => Promise<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('luna-guided-tarot', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Armazenamento indisponível.'));
  });
  try {
    const tx = db.transaction('progress', mode);
    const store = tx.objectStore('progress');
    const finished = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error('Gravação interrompida.'));
    });
    const access: Access = {
      get: key => new Promise((resolve, reject) => {
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
      put: (key, value) => { store.put(value, key); },
    };
    const pending = work(access).catch(error => { try { tx.abort(); } catch { /* Already settled. */ } throw error; });
    const [result] = await Promise.all([pending, finished]);
    return result;
  } finally {
    db.close();
  }
}

function validDraft(value: unknown, count: number): value is Draft {
  return object(value) && typeof value.id === 'string' && versionNumber(value.version) && typeof value.variant === 'string'
    && (value.cursor === 'review' || (typeof value.cursor === 'number' && Number.isInteger(value.cursor) && value.cursor >= 0 && value.cursor < count))
    && (value.editingReview === undefined || typeof value.editingReview === 'boolean')
    && typeof value.frozen === 'boolean' && Array.isArray(value.choices) && value.choices.length <= count
    && value.choices.every(isChoice) && new Set(value.choices.map(c => c.questionId)).size === value.choices.length
    && (!value.frozen || (value.choices.length === count && value.cursor === 'review'));
}

// The first transition keeps its original keys and record format.
const keys = {
  observar: { session: 'session', result: 'result:', grant: 'interpretar' },
  interpretar: { session: 'interpretar:session', result: 'interpretar:result:', grant: 'ler-em-contexto' },
  'ler-em-contexto': { session: 'ler-em-contexto:session', result: 'ler-em-contexto:result:', grant: 'combinar-cartas' },
};

async function read(access: Access, transition: Transition): Promise<Progress> {
  const key = keys[transition];
  const count = questionCount[transition];
  const raw = await access.get(key.session);
  const session: Session = {revision: 0, seen: []};
  let invalid = false;
  if (raw !== undefined) {
    if (!object(raw) || typeof raw.revision !== 'number' || !Number.isSafeInteger(raw.revision) || raw.revision < 0
        || !Array.isArray(raw.seen) || !raw.seen.every(id => typeof id === 'string')) invalid = true;
    else {
      session.revision = raw.revision;
      session.seen = raw.seen;
      if (validDraft(raw.draft, count)) session.draft = raw.draft;
      else if (raw.draft !== undefined) invalid = true;
      if (typeof raw.resultId === 'string') session.resultId = raw.resultId;
      else if (raw.resultId !== undefined) invalid = true;
    }
  }
  const latest = session.resultId ? await access.get(key.result + session.resultId) : undefined;
  const result = isResult(latest, count) && latest.id === session.resultId ? latest : undefined;
  const grant = await access.get(key.grant);
  const evidence = object(grant) && typeof grant.id === 'string' ? await access.get(key.result + grant.id) : undefined;
  const unlocked = object(grant) && isResult(evidence, count) && evidence.id === grant.id && evidence.version === grant.version && evidence.total === count;
  return {session, result, unlocked, invalid: invalid || (!!session.resultId && !result)};
}

export const readProgress = (transition: Transition) => transaction('readonly', access => read(access, transition));

export async function editProgress(transition: Transition, revision: number, change: (session: Session) => Session) {
  return transaction('readwrite', async access => {
    const current = await read(access, transition);
    if (current.session.revision !== revision) return {progress: current, applied: false};
    const session = {...change(current.session), revision: revision + 1};
    access.put(keys[transition].session, session);
    return {progress: {...current, session, invalid: false}, applied: true};
  });
}

export async function confirmProgress(transition: Transition, result: Result, stillActive: () => boolean) {
  const key = keys[transition];
  const count = questionCount[transition];
  return transaction('readwrite', async access => {
    const current = await read(access, transition);
    const draft = current.session.draft;
    if (!isResult(result, count) || !draft?.frozen || draft.id !== result.id || draft.version !== result.version || draft.variant !== result.variant
        || !result.items.every(item => draft.choices.some(c => c.questionId === item.questionId && c.optionId === item.optionId))) {
      return {progress: current, milestone: false};
    }
    if (await access.get(key.result + result.id) !== undefined) return {progress: current, milestone: false};
    if (!stillActive()) return {progress: current, milestone: false};
    const session = {...current.session, revision: current.session.revision + 1, draft: undefined, resultId: result.id};
    const milestone = result.total === count && !current.unlocked;
    access.put(key.result + result.id, result);
    if (milestone) access.put(key.grant, { id: result.id, version: result.version });
    access.put(key.session, session);
    return {progress: {session, result, unlocked: current.unlocked || milestone, invalid: false}, milestone};
  });
}
