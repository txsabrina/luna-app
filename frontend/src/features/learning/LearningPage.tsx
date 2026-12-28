import { useEffect, useState } from 'react';
import { request } from './api';
import { firstStepsModulePath, foolLessonId, isLesson, isNavigation } from './contracts';
import type { Lesson, Navigation } from './contracts';
import { LessonPlayer } from './LessonPlayer';
import { remotePreview } from '../preview/data';
import './learning.css';

type State = { kind: 'loading' } | { kind: 'error'; message: string }
  | { kind: 'lesson'; lesson: Lesson } | { kind: 'navigation'; navigation: Navigation };

export function LearningPage({ path, onReview }: { path: string; onReview?: (lesson: Lesson) => void }) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [retry, setRetry] = useState(0);
  const [, section, id] = path.split('/');
  const isTrail = section === 'trails' && id === 'tarot';
  const firstSteps = path === firstStepsModulePath;
  const courseHref = firstSteps ? '/preview/taro/cartas-e-fundamentos' : '/courses/tarot-cards-foundations';
  const isContentNavigation = isTrail || section === 'courses' || section === 'modules';
  useEffect(() => {
    if (isTrail) return;
    const controller = new AbortController();
    async function load() {
      setState({ kind: 'loading' });
      try {
        const endpoint = `/${section}/${encodeURIComponent(id ?? '')}`;
        if (section === 'lessons') {
          const lesson = await request(endpoint, (value): value is Lesson => isLesson(value, id), controller.signal);
          if (!controller.signal.aborted) setState({ kind: 'lesson', lesson });
        } else if (section === 'courses' || section === 'modules') {
          const navigation = await request(endpoint, isNavigation, controller.signal);
          if (!controller.signal.aborted) setState({ kind: 'navigation', navigation });
        } else throw new Error('Este caminho ainda não está disponível.');
      } catch (error) {
        if (!controller.signal.aborted) setState({ kind: 'error', message: error instanceof Error
          ? error.message : 'Não foi possível carregar o conteúdo.' });
      }
    }
    void load();
    return () => controller.abort();
  }, [section, id, retry, isTrail]);

  return <section className="learning-page">
    {isContentNavigation && <a className="lp-back" href={isTrail ? '/' : section === 'courses' ? '/trails/tarot' : courseHref}>
      {isTrail ? 'Voltar às trilhas' : section === 'courses' ? 'Voltar à trilha de Tarô' : 'Voltar ao curso'}
    </a>}
    {section !== 'lessons' && <nav className="lesson-breadcrumb" aria-label="Hierarquia de estudos">
      <a href="/">Trilhas</a><span aria-hidden="true"> / </span>
      <a href="/trails/tarot">Tarô</a>
      {(section === 'courses' || section === 'modules') && <>
        <span aria-hidden="true"> / </span><a href={courseHref}>Cartas e fundamentos</a>
      </>}
      {section === 'modules' && <>
        <span aria-hidden="true"> / </span>{firstSteps ? <span aria-current="page">Primeiros passos</span> : <a href="/modules/major-arcana">Arcanos Maiores</a>}
      </>}
    </nav>}
    {isTrail ? <article className="lesson-surface">
      <h1>Tarô</h1><p>Investigue imagens e tradições simbólicas com interpretações contextualizadas.</p>
      <p>Quatro cursos planejados. A aula de O Louco está disponível.</p>
      <ul className="navigation-list"><li><a href="/courses/tarot-cards-foundations">Cartas e fundamentos</a><p>{remotePreview.description} — quatro caminhos.</p></li></ul>
    </article> : <>
      {state.kind === 'loading' && <p className="notice" role="status">Carregando conteúdo…</p>}
      {state.kind === 'error' && <div className="notice" role="alert"><h1>Conteúdo não acessível</h1>
        <p>{state.message}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Tentar novamente</button>
      </div>}
      {state.kind === 'navigation' && <article className="lesson-surface">
        {!firstSteps && <p className="lesson-badge">{remotePreview.description}</p>}
        <h1>{state.navigation.title}</h1>
        <p>{firstSteps ? 'Três aulas opcionais. Comece pela que quiser.' : 'O restante do conteúdo está em produção.'}</p>
        <ul className="navigation-list">{state.navigation.children.map(child => <li key={child.id}>
          {firstSteps ? <>
            <h2>{child.title}</h2><p>{child.description}</p>
            {child.status === 'AVAILABLE' && <a href={`/lessons/${encodeURIComponent(child.id)}`} aria-label={`Abrir aula: ${child.title}`}>Abrir aula</a>}
          </> : <>
            <a href={`/${section === 'courses' ? 'modules' : 'lessons'}/${encodeURIComponent(child.id)}`}>{child.title}</a>
            {(child.id === foolLessonId || (section === 'courses' && child.status === 'PREVIEW')) && <p>{remotePreview.description}</p>}
          </>}
        </li>)}</ul>
      </article>}
      {state.kind === 'lesson' && <LessonPlayer key={`${state.lesson.id}-${state.lesson.contentVersion}`} lesson={state.lesson} onReview={onReview} />}
    </>}
  </section>;
}
