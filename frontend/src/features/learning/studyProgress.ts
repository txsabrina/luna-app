import { foolLessonId } from './contracts';
import type { Lesson } from './contracts';

const storageVersion = 1;
const progressKey = `luna:study-progress:${foolLessonId}`;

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

export function readStudyProgress(): Progress | null {
  try {
    const raw = window.localStorage.getItem(progressKey);
    if (raw === null) return null;
    const value = JSON.parse(raw);
    if (!value || value.storageVersion !== storageVersion || value.lessonId !== foolLessonId
      || !Number.isSafeInteger(value.contentVersion) || value.contentVersion < 1
      || !isStepId(value.stepId) || !Array.isArray(value.traversed) || !value.traversed.every(isStepId)
      || !['open', 'partial', 'completed'].includes(value.ending)) return null;

    const { lessonId, contentVersion, stepId, ending } = value;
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

export function writeStudyProgress(progress: Progress | null): boolean {
  try {
    if (progress) window.localStorage.setItem(progressKey, JSON.stringify(progress));
    else window.localStorage.removeItem(progressKey);
    return true;
  } catch {
    return false;
  }
}

export function watchStudyProgress(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === progressKey || event.key === null) onChange();
  }
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', onChange);
  };
}
