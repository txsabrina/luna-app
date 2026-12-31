const endpoint = '/api/v1/guided/tarot';
export const guidedPath = '/preview/taro/percurso';
export const questionCount = { observar: 3, interpretar: 2, 'ler-em-contexto': 2 } as const;
export type Transition = keyof typeof questionCount;
const alternateCard = { observar: 'cups-page', interpretar: 'major-02-high-priestess', 'ler-em-contexto': 'major-00-fool' };

export type Choice = { questionId: string; optionId: string };
type Option = { id: string; label: string };
export type Variant = {
  id: string; title: string; alt: string; description: string; scene?: string;
  contextQuestion?: string;
  secondCard?: { id: string; title: string; description: string };
  questions: { id: string; prompt: string; options: Option[] }[];
};
export type Practice = { enabled: boolean; version: number; instructions: string; variants: Variant[] };
export type Result = {
  id: string; version: number; variant: string; title: string; total: number; success?: string | null;
  items: (Choice & { prompt: string; selected: string; correct: boolean; feedback: string })[];
};

export const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
export const versionNumber = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
export const isChoice = (value: unknown): value is Choice => object(value) && typeof value.questionId === 'string' && typeof value.optionId === 'string';

export function isResult(value: unknown, count: number): value is Result {
  return object(value) && typeof value.id === 'string' && versionNumber(value.version) && typeof value.variant === 'string'
    && typeof value.title === 'string' && Array.isArray(value.items) && value.items.length === count
    && value.items.every(item => object(item) && typeof item.prompt === 'string' && typeof item.selected === 'string'
      && typeof item.feedback === 'string' && typeof item.correct === 'boolean' && isChoice(item))
    && new Set(value.items.map(item => item.questionId)).size === count
    && value.total === value.items.filter(item => item.correct).length
    && (value.total === count ? typeof value.success === 'string' : value.success == null);
}

function isVariant(value: unknown, transition: Transition): value is Variant {
  const count = questionCount[transition];
  return object(value) && (value.id === 'major-01-magician' || value.id === alternateCard[transition])
    && typeof value.title === 'string' && typeof value.alt === 'string' && typeof value.description === 'string'
    && (transition === 'observar' ? value.scene === undefined : typeof value.scene === 'string')
    && (transition === 'ler-em-contexto'
      ? typeof value.contextQuestion === 'string' && object(value.secondCard)
        && value.secondCard.id === (value.id === 'major-01-magician' ? 'major-02-high-priestess' : 'major-17-star')
        && typeof value.secondCard.title === 'string' && typeof value.secondCard.description === 'string'
      : value.contextQuestion === undefined && value.secondCard === undefined)
    && Array.isArray(value.questions) && value.questions.length === count && new Set(value.questions.map(q => q?.id)).size === count
    && value.questions.every(q => object(q) && typeof q.id === 'string' && typeof q.prompt === 'string'
      && Array.isArray(q.options) && q.options.length === 3 && new Set(q.options.map(o => o?.id)).size === 3
      && q.options.every(o => object(o) && typeof o.id === 'string' && typeof o.label === 'string'));
}

export async function loadPractice(signal?: AbortSignal, transition: Transition = 'observar'): Promise<Practice> {
  const response = await fetch(`${endpoint}/${transition}`, { signal, cache: 'no-store' });
  const data: unknown = await response.json();
  if (!response.ok || !object(data) || typeof data.enabled !== 'boolean' || !versionNumber(data.version)
      || typeof data.instructions !== 'string' || !Array.isArray(data.variants) || !data.variants.every(v => isVariant(v, transition))
       || (data.enabled && data.variants[0]?.id !== 'major-01-magician')
       || (data.enabled && transition === 'ler-em-contexto' && data.variants[1]?.id !== alternateCard[transition])
      || new Set(data.variants.map(v => v.id)).size !== data.variants.length) throw new Error('Conteúdo indisponível.');
  return {enabled: data.enabled, version: data.version, instructions: data.instructions, variants: data.variants};
}

export class PracticeChanged extends Error {
  readonly status: number;

  constructor(status: number) {
    super('A prática mudou.');
    this.status = status;
  }
}

export async function evaluateAttempt(submission: {id: string; version: number; variant: string; choices: Choice[]}, transition: Transition): Promise<Result> {
  const practiceEndpoint = transition === 'observar' ? endpoint : `${endpoint}/${transition}`;
  const response = await fetch(`${practiceEndpoint}/attempts/evaluate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(submission),
  });
  if (response.status === 409 || response.status === 404) throw new PracticeChanged(response.status);
  if (!response.ok) throw new Error('Conferência indisponível.');
  const data: unknown = await response.json();
  if (!isResult(data, questionCount[transition]) || data.id !== submission.id || data.version !== submission.version || data.variant !== submission.variant
      || !data.items.every(item => submission.choices.some(choice => choice.questionId === item.questionId && choice.optionId === item.optionId))) {
    throw new Error('A conferência não corresponde às escolhas.');
  }
  return data;
}
