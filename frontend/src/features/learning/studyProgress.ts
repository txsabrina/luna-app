import { foolLessonId } from './contracts';
import type { Lesson } from './contracts';

const storageVersion = 1;
const progressKey = (lessonId: string) => `luna:study-progress:${lessonId}`;

type Progress = {
  storageVersion: typeof storageVersion;
  lessonId: string;
  contentVersion: number;
  stepId: string;
  traversed: string[];
  ending: 'open' | 'partial' | 'completed';
};

function isStepId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function readStudyProgress(lessonId = foolLessonId): Progress | null {
  try {
    const raw = window.localStorage.getItem(progressKey(lessonId));
    if (raw === null) return null;
    const value = JSON.parse(raw);
    if (!value || value.storageVersion !== storageVersion || value.lessonId !== lessonId
      || !Number.isSafeInteger(value.contentVersion) || value.contentVersion < 1
      || !isStepId(value.stepId) || !Array.isArray(value.traversed) || !value.traversed.every(isStepId)
      || !['open', 'partial', 'completed'].includes(value.ending)) return null;

    const { contentVersion, stepId, ending } = value;
    return { storageVersion, lessonId, contentVersion, stepId, ending, traversed: [...new Set<string>(value.traversed)] };
  } catch {
    return null;
  }
}

export function resolveStudyProgress(lesson: Lesson, saved: Progress | null): Progress {
  const validIds = new Set(lesson.steps.map(step => step.id));
  const traversed = saved?.traversed.filter(id => validIds.has(id)) ?? [];
  const stepId = saved && validIds.has(saved.stepId) ? saved.stepId : lesson.steps[0].id;
  let ending: Progress['ending'] = 'open';
  if (saved?.contentVersion === lesson.contentVersion) {
    if (saved.ending === 'completed' && traversed.length === validIds.size) ending = 'completed';
    if (saved.ending === 'partial') ending = 'partial';
  }
  return { storageVersion, lessonId: lesson.id, contentVersion: lesson.contentVersion, stepId, traversed, ending };
}

export function lessonActionLabel(lesson: Lesson, saved: Progress | null) {
  const restored = resolveStudyProgress(lesson, saved);
  if (restored.ending === 'completed') return 'Revisitar aula';
  if (saved && (restored.stepId === saved.stepId || restored.traversed.length > 0)) return 'Retomar aula';
  return 'Abrir aula';
}

export function writeStudyProgress(progress: Progress | null, lessonId = foolLessonId): boolean {
  try {
    if (progress) window.localStorage.setItem(progressKey(progress.lessonId), JSON.stringify(progress));
    else window.localStorage.removeItem(progressKey(lessonId));
    return true;
  } catch {
    return false;
  }
}

export function watchStudyProgress(onChange: () => void, lessonId = foolLessonId) {
  const key = progressKey(lessonId);
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) onChange();
  }
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', onChange);
  };
}
