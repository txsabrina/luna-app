export type Lume = { mood: string; message: string };
export type Option = { id: string; label: string };
type BaseStep = { id: string; title: string; lume?: Lume | null };
export type Explanation = BaseStep & {
  type: 'explanation'; paragraphs: string[]; cta: string;
};
export type Observation = BaseStep & {
  type: 'observation'; cardId: StudyCardId; imageAlt: string; instruction?: string | null;
  options: (Option & { feedback: string })[];
};
export type SingleChoice = BaseStep & {
  type: 'single-choice'; question: string; options: Option[]; paragraphs?: string[] | null;
};
export type Exploration = BaseStep & {
  type: 'exploration'; cardId: StudyCardId; imageAlt: string; paragraphs: string[];
  symbols: (Option & { observation: string; interpretation: string })[]; reflection?: string | null;
};
export type Classification = BaseStep & {
  type: 'classification'; instruction?: string | null; items: Option[]; categories: Option[];
  paragraphs?: string[] | null; note?: string | null;
};
export type Study = BaseStep & {
  type: 'study'; paragraphs: string[];
  blocks: { label: string | null; paragraphs: string[]; collapsible: boolean }[];
  cardMode: 'none' | 'visible' | 'reveal' | 'rotate'; cardId?: StudyCardId | null;
  imageAlt?: string | null; afterReveal?: string[] | null; reflection?: string | null; cta: string;
};
export type ClassificationEvaluation = { correct: boolean; explanation?: string | null; items: {
  itemId: string; selectedCategoryId: string; expectedCategoryId: string; correct: boolean; feedback: string;
}[] };
export type Step = Explanation | Observation | SingleChoice | Exploration | Classification | Study;
export type Lesson = {
  id: string; contentVersion: number; title: string; status: 'AVAILABLE';
  objectives: string[]; steps: Step[];
  paths: { id: string; title: string; stepIds: string[] }[];
  completionMessage?: string | null;
  partialCompletionMessage?: string | null;
};
export type Navigation = {
  id: string; title: string; status: 'PREVIEW' | 'AVAILABLE'; parentId: string;
  children: { id: string; title: string; status: 'PREVIEW' | 'AVAILABLE'; description?: string }[];
};
export type Evaluation = {
  correct: boolean; selectedOptionFeedback: string;
  expectedOptionId: string; explanation: string | null;
};

type ObjectValue = Record<string, unknown>;
function object(value: unknown): value is ObjectValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}
function options(value: unknown, observation = false): boolean {
  if (!Array.isArray(value) || value.length === 0) return false;
  const ids = new Set<string>();
  return value.every(item => {
    if (!object(item) || typeof item.id !== 'string' || typeof item.label !== 'string'
      || !item.id.trim() || !item.label.trim() || ids.has(item.id) || (observation && typeof item.feedback !== 'string')) return false;
    ids.add(item.id);
    return true;
  });
}
function isStep(value: unknown, cardId: StudyCardId, editorialBatch: boolean): value is Step {
  if (!object(value) || typeof value.id !== 'string' || !value.id.trim() || typeof value.title !== 'string'
    || (!(editorialBatch && value.lume == null) && (!object(value.lume) || typeof value.lume.mood !== 'string'
    || typeof value.lume.message !== 'string'))) return false;
  switch (value.type) {
    case 'study': return strings(value.paragraphs) && typeof value.cta === 'string'
      && ['none', 'visible', 'reveal', 'rotate'].includes(String(value.cardMode))
      && (value.cardMode === 'none' || (value.cardId === cardId && typeof value.imageAlt === 'string'))
      && (value.cardMode !== 'reveal' || strings(value.afterReveal))
      && (value.afterReveal == null || strings(value.afterReveal))
      && (value.reflection == null || typeof value.reflection === 'string')
      && Array.isArray(value.blocks) && value.blocks.every(block => object(block)
        && (typeof block.label === 'string' || (editorialBatch && block.label === null && block.collapsible === false))
        && strings(block.paragraphs) && typeof block.collapsible === 'boolean');
    case 'explanation': return strings(value.paragraphs) && typeof value.cta === 'string';
    case 'observation': return value.cardId === cardId && !('imagePath' in value)
      && (value.instruction == null || typeof value.instruction === 'string')
      && typeof value.imageAlt === 'string' && options(value.options, true);
    case 'exploration': return value.cardId === cardId && typeof value.imageAlt === 'string'
      && strings(value.paragraphs) && options(value.symbols) && (value.symbols as ObjectValue[]).every(symbol =>
        typeof symbol.observation === 'string' && typeof symbol.interpretation === 'string')
      && (value.reflection == null || typeof value.reflection === 'string');
    case 'classification': return (typeof value.instruction === 'string' || (editorialBatch && value.instruction == null)) && options(value.items)
      && (value.paragraphs == null || strings(value.paragraphs)) && (value.note == null || typeof value.note === 'string')
      && options(value.categories) && (value.categories as unknown[]).length >= 2
      && !('assessments' in value) && !('expectedCategoryId' in value) && !('feedback' in value)
      && (value.items as ObjectValue[]).every(item => !('expectedCategoryId' in item) && !('feedback' in item));
    case 'single-choice': return typeof value.question === 'string' && options(value.options)
      && (value.paragraphs == null || strings(value.paragraphs))
      && !('expectedOptionId' in value) && !('feedback' in value)
      && (value.options as ObjectValue[]).every(option => !('feedback' in option) && !('expectedOptionId' in option));
    default: return false;
  }
}
export const foolLessonId = 'fool-first-step';
export const foolLessonPath = `/lessons/${foolLessonId}`;
export const foolReviewPath = `${foolLessonPath}/review`;
export const foolContentVersion = 4;
export const foolStepCount = 20;
export const magicianLessonId = 'magician-intention-to-action';
export const magicianLessonPath = `/lessons/${magicianLessonId}`;
export const magicianCardId = 'major-01-magician';
export const firstStepsModuleId = 'tarot-foundations';
export const firstStepsModulePath = `/modules/${firstStepsModuleId}`;
const firstStepsLessons = ['first-steps-deck', 'first-steps-image', 'first-steps-reading'];

export function isFirstStepsLesson(id: string) {
  return firstStepsLessons.includes(id);
}

const wandsLessons = {
  'wands-ace': { id: 'wands-ace-first-attempt', version: 1, steps: 15 },
  'wands-two': { id: 'wands-two-comparing-directions', version: 1, steps: 15 },
  'wands-three': { id: 'wands-three-following-up', version: 1, steps: 15 },
  'wands-four': { id: 'wands-four-recognizing-a-milestone', version: 1, steps: 15 },
  'wands-five': { id: 'wands-five-comparing-proposals', version: 1, steps: 15 },
  'wands-six': { id: 'wands-six-scoping-recognition', version: 1, steps: 15 },
  'wands-seven': { id: 'wands-seven-defending-a-criterion', version: 1, steps: 15 },
  'wands-eight': { id: 'wands-eight-ordering-actions', version: 1, steps: 15 },
  'wands-nine': { id: 'wands-nine-sustaining-effort', version: 1, steps: 15 },
  'wands-ten': { id: 'wands-ten-redistributing-the-load', version: 1, steps: 15 },
  'wands-page': { id: 'wands-page-exploring-a-question', version: 1, steps: 15 },
  'wands-knight': { id: 'wands-knight-calibrating-the-pace', version: 1, steps: 15 },
  'wands-queen': { id: 'wands-queen-opening-participation', version: 1, steps: 15 },
  'wands-king': { id: 'wands-king-delegating-decisions', version: 1, steps: 15 },
};

const cupsLessons = {
  'cups-ace': { id: 'cups-ace-making-room-for-a-response', version: 1, steps: 15 },
  'cups-two': { id: 'cups-two-making-a-mutual-agreement', version: 1, steps: 15 },
  'cups-three': { id: 'cups-three-sharing-an-experience', version: 1, steps: 15 },
  'cups-four': { id: 'cups-four-considering-an-offer', version: 1, steps: 15 },
  'cups-five': { id: 'cups-five-naming-loss-and-what-remains', version: 1, steps: 15 },
  'cups-six': { id: 'cups-six-adapting-a-remembered-practice', version: 1, steps: 15 },
  'cups-seven': { id: 'cups-seven-checking-possibilities', version: 1, steps: 15 },
  'cups-eight': { id: 'cups-eight-deciding-whether-to-continue', version: 1, steps: 15 },
  'cups-nine': { id: 'cups-nine-naming-what-satisfied', version: 1, steps: 15 },
  'cups-ten': { id: 'cups-ten-making-room-for-different-experiences', version: 1, steps: 15 },
  'cups-page': { id: 'cups-page-experimenting-with-surprise', version: 1, steps: 15 },
  'cups-knight': { id: 'cups-knight-making-room-for-an-answer', version: 1, steps: 15 },
  'cups-queen': { id: 'cups-queen-checking-understanding', version: 1, steps: 15 },
  'cups-king': { id: 'cups-king-owning-a-decision', version: 1, steps: 15 },
};

const swordsLessons = {
  'swords-ace': { id: 'swords-ace-framing-a-question', version: 1, steps: 15 },
  'swords-two': { id: 'swords-two-keeping-a-decision-open', version: 1, steps: 15 },
  'swords-three': { id: 'swords-three-naming-the-impact', version: 1, steps: 15 },
  'swords-four': { id: 'swords-four-pausing-the-effort', version: 1, steps: 15 },
  'swords-five': { id: 'swords-five-naming-the-cost-of-a-dispute', version: 1, steps: 15 },
  'swords-six': { id: 'swords-six-organizing-a-transition', version: 1, steps: 15 },
  'swords-seven': { id: 'swords-seven-sharing-what-affects-an-agreement', version: 1, steps: 15 },
  'swords-eight': { id: 'swords-eight-checking-a-possible-barrier', version: 1, steps: 15 },
  'swords-nine': { id: 'swords-nine-separating-fact-from-fear', version: 1, steps: 15 },
  'swords-ten': { id: 'swords-ten-closing-an-attempt', version: 1, steps: 15 },
  'swords-page': { id: 'swords-page-checking-the-source', version: 1, steps: 15 },
  'swords-knight': { id: 'swords-knight-giving-a-timely-notice', version: 1, steps: 15 },
  'swords-queen': { id: 'swords-queen-giving-usable-feedback', version: 1, steps: 15 },
  'swords-king': { id: 'swords-king-explaining-a-decision', version: 1, steps: 15 },
};

const pentaclesLessons = {
  'pentacles-ace': { id: 'pentacles-ace-testing-an-available-resource', version: 1, steps: 15 },
  'pentacles-two': { id: 'pentacles-two-reorganizing-demands', version: 1, steps: 15 },
  'pentacles-three': { id: 'pentacles-three-fitting-contributions-together', version: 1, steps: 15 },
  'pentacles-four': { id: 'pentacles-four-using-a-reserve', version: 1, steps: 15 },
  'pentacles-five': { id: 'pentacles-five-removing-an-access-barrier', version: 1, steps: 15 },
  'pentacles-six': { id: 'pentacles-six-offering-help-with-boundaries', version: 1, steps: 15 },
  'pentacles-seven': { id: 'pentacles-seven-deciding-when-to-reassess', version: 1, steps: 15 },
  'pentacles-eight': { id: 'pentacles-eight-refining-a-skill', version: 1, steps: 15 },
  'pentacles-nine': { id: 'pentacles-nine-choosing-with-autonomy', version: 1, steps: 15 },
  'pentacles-ten': { id: 'pentacles-ten-passing-on-a-practice', version: 1, steps: 15 },
  'pentacles-page': { id: 'pentacles-page-preparing-a-first-attempt', version: 1, steps: 15 },
  'pentacles-knight': { id: 'pentacles-knight-maintaining-an-adaptable-routine', version: 1, steps: 15 },
  'pentacles-queen': { id: 'pentacles-queen-making-care-usable', version: 1, steps: 15 },
  'pentacles-king': { id: 'pentacles-king-managing-a-shared-resource', version: 1, steps: 15 },
};

const lessonCatalog = {
  'major-00-fool': { id: foolLessonId, version: foolContentVersion, steps: foolStepCount },
  [magicianCardId]: { id: magicianLessonId, version: 1, steps: 16 },
  'major-02-high-priestess': { id: 'high-priestess-before-the-silence', version: 1, steps: 15 },
  'major-03-empress': { id: 'empress-conditions-for-growth', version: 1, steps: 15 },
  'major-04-emperor': { id: 'emperor-purpose-of-structure', version: 1, steps: 15 },
  'major-05-hierophant': { id: 'hierophant-learning-from-tradition', version: 1, steps: 15 },
  'major-06-lovers': { id: 'lovers-choosing-what-matters', version: 1, steps: 15 },
  'major-07-chariot': { id: 'chariot-keeping-direction', version: 1, steps: 15 },
  'major-08-strength': { id: 'strength-measured-firmness', version: 1, steps: 15 },
  'major-09-hermit': { id: 'hermit-light-for-the-next-step', version: 1, steps: 15 },
  'major-10-wheel-of-fortune': { id: 'wheel-of-fortune-adapting-to-change', version: 1, steps: 15 },
  'major-11-justice': { id: 'justice-criteria-for-decisions', version: 1, steps: 15 },
  'major-12-hanged-man': { id: 'hanged-man-purposeful-pause', version: 1, steps: 15 },
  'major-13-death': { id: 'death-naming-what-ended', version: 1, steps: 15 },
  'major-14-temperance': { id: 'temperance-adjusting-the-mix', version: 1, steps: 15 },
  'major-15-devil': { id: 'devil-benefits-and-costs', version: 1, steps: 15 },
  'major-16-tower': { id: 'tower-what-the-rupture-revealed', version: 1, steps: 15 },
  'major-17-star': { id: 'star-caring-for-hope', version: 1, steps: 15 },
  'major-18-moon': { id: 'moon-walking-through-uncertainty', version: 1, steps: 15 },
  'major-19-sun': { id: 'sun-sharing-clarity', version: 1, steps: 15 },
  'major-20-judgement': { id: 'judgement-reconsidering-without-condemnation', version: 1, steps: 15 },
  'major-21-world': { id: 'world-closing-without-perfection', version: 1, steps: 15 },
  ...wandsLessons,
  ...cupsLessons,
  ...swordsLessons,
  ...pentaclesLessons,
};
export type StudyCardId = keyof typeof lessonCatalog;
const studyCards = Object.keys(lessonCatalog) as StudyCardId[];

export function catalogLessonId(cardId: string) {
  const card = studyCards.find(id => id === cardId && id !== 'major-00-fool');
  return card && lessonCatalog[card].id;
}

export function isStudyLessonPath(path: string) {
  return firstStepsLessons.some(id => path === `/lessons/${id}`)
    || studyCards.some(card => path === `/lessons/${lessonCatalog[card].id}`);
}

export function studyCardId(lessonId: string) {
  return studyCards.find(card => lessonCatalog[card].id === lessonId);
}

export function minorArcanaLessonGroup(lessonId: string) {
  const cardId = studyCardId(lessonId);
  if (cardId?.startsWith('wands-')) return 'wands';
  if (cardId?.startsWith('cups-')) return 'cups';
  if (cardId?.startsWith('swords-')) return 'swords';
  if (cardId?.startsWith('pentacles-')) return 'pentacles';
}

export function isLesson(value: unknown, id = foolLessonId): value is Lesson {
  const introductory = isFirstStepsLesson(id);
  const cardId = introductory ? 'major-00-fool' : studyCardId(id);
  if (!cardId) return false;
  const metadata = introductory ? { version: 1, steps: 8 } : lessonCatalog[cardId];
  return object(value) && value.id === id
    && value.contentVersion === metadata.version && typeof value.title === 'string'
    && (id !== foolLessonId ? typeof value.completionMessage === 'string' && !!value.completionMessage.trim()
      : value.completionMessage == null || typeof value.completionMessage === 'string')
    && value.status === 'AVAILABLE' && strings(value.objectives)
    && (value.partialCompletionMessage == null || typeof value.partialCompletionMessage === 'string')
    && Array.isArray(value.steps) && value.steps.length === metadata.steps
    && value.steps.every(step => isStep(step, cardId, introductory || metadata.steps === 15))
    && new Set(value.steps.map(step => step.id)).size === value.steps.length
    && Array.isArray(value.paths) && value.paths.length === 4
    && value.paths.every(path => object(path) && typeof path.id === 'string' && typeof path.title === 'string'
      && strings(path.stepIds) && path.stepIds.length > 0)
    && new Set(value.paths.map(path => path.id)).size === 4
    && JSON.stringify(value.paths.flatMap(path => path.stepIds)) === JSON.stringify(value.steps.map(step => step.id))
    && !('assessments' in value);
}
export function isNavigation(value: unknown): value is Navigation {
  return object(value) && typeof value.id === 'string' && typeof value.title === 'string'
    && (value.status === 'PREVIEW' || value.status === 'AVAILABLE') && typeof value.parentId === 'string'
    && Array.isArray(value.children) && value.children.every(child => object(child)
      && typeof child.id === 'string' && typeof child.title === 'string' && (child.status === 'PREVIEW' || child.status === 'AVAILABLE')
      && (child.description === undefined || typeof child.description === 'string'));
}
export function isClassificationEvaluation(value: unknown): value is ClassificationEvaluation {
  return object(value) && typeof value.correct === 'boolean' && Array.isArray(value.items)
    && (value.explanation == null || typeof value.explanation === 'string')
    && value.items.every(item => object(item) && typeof item.itemId === 'string'
      && typeof item.selectedCategoryId === 'string' && typeof item.expectedCategoryId === 'string'
      && typeof item.correct === 'boolean' && typeof item.feedback === 'string');
}
export function isEvaluation(value: unknown): value is Evaluation {
  return object(value) && typeof value.correct === 'boolean'
    && typeof value.selectedOptionFeedback === 'string'
    && typeof value.expectedOptionId === 'string' && (value.explanation === null || typeof value.explanation === 'string');
}
