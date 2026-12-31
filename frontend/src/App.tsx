import { useEffect, useState } from 'react';
import './App.css';
import { LearningPage } from './features/learning/LearningPage';
import { FoolReview } from './features/learning/FoolReview';
import { firstStepsModulePath, foolLessonPath, foolReviewPath, isFirstStepsLesson, isStudyLessonPath, minorArcanaLessonGroup } from './features/learning/contracts';
import { getCardGroup, groupHref, modulesHref } from './features/preview/cardSelectors';
import { apiAccessMessage, request } from './features/learning/api';
import type { Lesson } from './features/learning/contracts';
import { PreviewPage, type PreviewPath } from './features/preview/PreviewPage';
import { GuidedTarot } from './features/guided/GuidedTarot';
import { guidedPath } from './features/guided/guidedApi';

import { ContentShell } from './components/ContentShell/ContentShell';
import { remotePreview } from './features/preview/data';
import './features/learning/study.css';

type Status = 'PLANNED' | 'IN_PROGRESS' | 'AVAILABLE';

type Trail = {
  id: string;
  title: string;
  description: string;
  plannedCourseCount: number;
  status: Status;
};

type Catalog =
  | { kind: 'loading' }
  | { kind: 'success'; trails: Trail[] }
  | { kind: 'error'; message: string; access: boolean };

const labels: Record<Status, string> = {
  PLANNED: 'Em planejamento',
  IN_PROGRESS: 'Em produção',
  AVAILABLE: 'Disponível',
};

const symbols: Record<string, string> = {
  tarot: '✦',
  numerology: '∞',
  patterns: '◌',
};

function isTrail(value: unknown): value is Trail {
  if (typeof value !== 'object' || value === null) return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.description === 'string' &&
    typeof item.plannedCourseCount === 'number' &&
    Number.isInteger(item.plannedCourseCount) &&
    item.plannedCourseCount >= 0 &&
    (item.status === 'PLANNED' ||
      item.status === 'IN_PROGRESS' ||
      item.status === 'AVAILABLE')
  );
}

function QuietMode({ className, quiet, setQuiet }: {
  className: string; quiet: boolean; setQuiet: (checked: boolean) => void;
}) {
  return <label className={className}>
    <input type="checkbox" aria-label="Modo tranquilo" aria-describedby="quiet-mode-description"
      checked={quiet} onChange={event => setQuiet(event.target.checked)} />
    <span><strong>Modo tranquilo</strong>
      <small id="quiet-mode-description">Reduz o movimento até recarregar ou abrir outra página. A preferência de movimento reduzido do dispositivo sempre vale.</small>
    </span>
  </label>;
}

const legacyPreviewPrefix = /^\/preview(?=\/|$)/;

function currentPath() {
  return window.location.pathname.replace(legacyPreviewPrefix, '').replace(/\/$/, '') || '/';
}

export default function App() {
  const [catalog, setCatalog] = useState<Catalog>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const [portraitAvailable, setPortraitAvailable] = useState(true);
  const [path, setPath] = useState(currentPath);
  const [reviewLesson, setReviewLesson] = useState<Lesson>();
  useEffect(() => {
    function updatePath() {
      const current = currentPath();
      const url = new URL(window.location.href);
      if (legacyPreviewPrefix.test(url.pathname)) {
        url.pathname = current;
        window.history.replaceState(window.history.state, '', url);
      }
      if (current !== foolReviewPath) setReviewLesson(undefined);
      setPath(current);
    }
    updatePath();
    window.addEventListener('popstate', updatePath);
    return () => window.removeEventListener('popstate', updatePath);
  }, []);
  const showCatalog = path === '/desenvolvimento' && import.meta.env.DEV;

  useEffect(() => {
    if (!showCatalog) return;
    const controller = new AbortController();

    async function load() {
      setCatalog({ kind: 'loading' });

      try {
        const data = await request('/trails', (value): value is Trail[] =>
          Array.isArray(value) && value.every(isTrail), controller.signal);
        if (!controller.signal.aborted) setCatalog({ kind: 'success', trails: data });
      } catch (error) {
        if (controller.signal.aborted) return;

        const access = apiAccessMessage(error);
        setCatalog({
          kind: 'error',
          access: Boolean(access),
          message: access ?? (error instanceof Error && !(error instanceof TypeError)
            ? error.message : 'Não foi possível conectar à API.'),
        });
      }
    }

    void load();
    return () => controller.abort();
  }, [attempt, showCatalog]);

  if ([guidedPath, `${guidedPath}/observar`, `${guidedPath}/interpretar`, `${guidedPath}/interpretar/verificacao`,
    `${guidedPath}/ler-em-contexto`, `${guidedPath}/ler-em-contexto/verificacao`, `${guidedPath}/combinar-cartas`].includes(path)) {
    return <GuidedTarot key={path} path={path} />;
  }

  if (path === '/' || path === '/trilhas' || path === '/biblioteca' || path === '/perfil' ||
      path === '/taro' || path === '/taro/cartas-e-fundamentos' ||
      path.startsWith('/taro/cartas-e-fundamentos/modulos/') || path.startsWith('/taro/cartas/') ||
      path.startsWith('/biblioteca/modulos/') || path.startsWith('/biblioteca/cartas/')) {
    return <PreviewPage path={path as PreviewPath} />;
  }

  if (path === foolReviewPath || isStudyLessonPath(path)) {
    const reviewing = path === foolReviewPath;
    const lessonPath = reviewing ? foolLessonPath : path;
    function openReview(lesson: Lesson) {
      window.history.pushState(null, '', foolReviewPath);
      setReviewLesson(lesson);
      setPath(foolReviewPath);
    }
    // Keep the player mounted for browser Back from the in-session review.
    const lessonId = lessonPath.slice('/lessons/'.length);
    const groupId = minorArcanaLessonGroup(lessonId);
    const group = groupId && getCardGroup(groupId);
    const moduleLink = isFirstStepsLesson(lessonId) ? { href: firstStepsModulePath, label: 'Primeiros passos' }
      : groupId && group ? { href: groupHref(groupId), label: group.name } : undefined;
    return <ContentShell study review={reviewing} moduleLink={moduleLink}><div className={quiet ? 'quiet' : ''}>
      {(!reviewing || reviewLesson) && <div hidden={reviewing}>
        <LearningPage key={lessonPath} path={lessonPath} onReview={lessonPath === foolLessonPath ? openReview : undefined} />
        <details className="study-preferences"><summary>Preferências da aula</summary>
          <QuietMode className="content-motion" quiet={quiet} setQuiet={setQuiet} />
        </details>
      </div>}
      {reviewing && <FoolReview sessionLesson={reviewLesson} />}
    </div></ContentShell>;
  }

  const suitModule = (['wands', 'cups', 'swords', 'pentacles'] as const).find(group => path === `/modules/${group}`);
  if (suitModule) {
    return <PreviewPage path={groupHref(suitModule) as PreviewPath} />;
  }

  if (path === '/trails/tarot' || /^\/(courses|modules)\/[^/]+$/.test(path)) {
    return <ContentShell directory={path === firstStepsModulePath}><div className={quiet ? 'quiet' : ''}><LearningPage key={path} path={path} />
      <QuietMode className="content-motion" quiet={quiet} setQuiet={setQuiet} />
    </div></ContentShell>;
  }

  if (!showCatalog) {
    const fromLibrary = path.startsWith('/biblioteca/');
    const fromTarot = path.startsWith('/taro/');
    const destination = fromLibrary ? '/biblioteca' : fromTarot ? modulesHref : '/';
    return <ContentShell preview directory active={fromLibrary ? 'library' : fromTarot ? 'trails' : null}>
      <section className="entry-recovery" aria-labelledby="missing-page">
        <h1 id="missing-page">Página não encontrada</h1>
        <p>Este endereço pode ter mudado. Escolha por onde continuar.</p>
        <a className="lp-action" href={destination}>{fromLibrary ? 'Voltar à biblioteca' : fromTarot ? 'Voltar a Cartas e fundamentos' : 'Voltar ao início'}</a>
        <a className="lp-action entry-secondary" href="/trilhas">Ver trilhas</a>
      </section>
    </ContentShell>;
  }

  return (
    <div className={`universe ${quiet ? 'quiet' : ''}`}>
      <header className="site-header">
        <a href="/" className="brand">
          <span aria-hidden="true">☾</span> LUNA
        </a>
        <span className="preview">Prévia de desenvolvimento</span>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <p className="eyebrow">Conhecimento em fases. No seu ritmo.</p>
          <h1 id="hero-title">Seu universo de estudos.</h1>
          <p className="hero-description">
            Observe, experimente e conecte ideias.
            Uma descoberta de cada vez.
          </p>
          <a className="primary-action development-entry" href="/">Ir para o Início do Luna</a>

          <aside className="lume-panel" aria-label="Mensagem da Lume">
            {portraitAvailable && (
              <img
                className="lume-image"
                src="/assets/lume.png"
                alt="Lume, a bruxinha companheira de estudos"
                onError={() => setPortraitAvailable(false)}
              />
            )}
            <div>
              <p className="eyebrow">Lume</p>
              <p>“Vamos observar antes de decorar? Nosso primeiro encontro é com O Louco.”</p>
              {!portraitAvailable && (
                <small>Retrato da personagem ainda não adicionado.</small>
              )}
            </div>
          </aside>
        </section>

        <section aria-labelledby="catalog-title">
          <h2 id="catalog-title">Escolha uma constelação</h2>
          <p className="muted">Três trilhas, diferentes formas de investigar.</p>

          {catalog.kind === 'loading' && (
            <p className="notice" role="status">Carregando as trilhas…</p>
          )}

          {catalog.kind === 'error' && (
            <div className="notice error" role="alert">
              <h3>{catalog.access ? 'Acesso ao catálogo' : 'Falha ao carregar o catálogo'}</h3>
              <p>{catalog.message}</p>
              {!catalog.access && <p>Se estiver usando a prévia local, confira se o Quarkus está rodando na porta 8080.</p>}
              <button onClick={() => setAttempt(value => value + 1)}>
                Tentar novamente
              </button>
            </div>
          )}

          {catalog.kind === 'success' && (
            <div className="trail-grid">
              {catalog.trails.map(trail => (
                <article className="trail-card" key={trail.id}>
                  <span className="trail-symbol" aria-hidden="true">
                    {symbols[trail.id] ?? '✦'}
                  </span>
                  <span className="status">{labels[trail.status]}</span>
                  <h3>{trail.title}</h3>
                  <p>{trail.description}</p>
                  <footer>{trail.plannedCourseCount} cursos planejados</footer>
                  {trail.id === 'tarot' ? <div className="preview-entry">
                    <p id="fool-preview-description" className="preview-description">{remotePreview.description}</p>
                    <a className="primary-action" href="/lessons/fool-first-step"
                      aria-describedby="fool-preview-description">Conhecer O Louco</a>
                  </div> : <p className="preparation-note">Cursos em preparação</p>}
                </article>
              ))}
            </div>
          )}
        </section>

        <QuietMode className="motion-setting" quiet={quiet} setQuiet={setQuiet} />

        <p className="scope-note">
          Catálogo em planejamento. {remotePreview.description}: quatro caminhos.
          Conquistas ainda não estão disponíveis.
        </p>
      </main>
    </div>
  );
}
