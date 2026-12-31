import { useEffect, useRef, useState } from 'react';
import { ApiError, apiAccessMessage, request } from '../learning/api';
import { catalogLessonId, isLesson, minorArcanaLessonGroup } from '../learning/contracts';
import type { Lesson } from '../learning/contracts';
import { lessonActionLabel, readStudyProgress, watchStudyProgress } from '../learning/studyProgress';
import { catalogCards } from './cards';
import { getCardGroup, modulesHref, searchCards } from './cardSelectors';
import type { CardGroupId } from './cards';
import { BackLink } from '../../components/ContentShell/BackLink';
import { CatalogCardImage } from './CatalogCardImage';
import './card-catalog.css';

const catalogPageSize = 4;
const dialogSizes = '(max-width: 420px) calc(94vw - 32px), 360px';

function NotFound({ kind, libraryHref }: { kind: 'card' | 'group'; libraryHref?: string }) {
  return <section className="lp-empty lp-catalog-not-found">
    <h1>{kind === 'card' ? 'Carta não encontrada' : 'Grupo não encontrado'}</h1>
    <p>Escolha um grupo para continuar consultando o baralho.</p>
    <a className="lp-action" href={libraryHref ?? modulesHref}>
      {libraryHref ? 'Voltar à biblioteca' : 'Voltar aos módulos'}
    </a>
  </section>;
}

export function CardCatalogPage({ groupId, libraryHref, cardLink }: {
  groupId: string; libraryHref?: string; cardLink: (id: string) => string;
}) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const group = getCardGroup(groupId);
  if (!group) return <NotFound kind="group" libraryHref={libraryHref} />;
  const cards = searchCards(groupId, query);
  const pageCount = Math.ceil(cards.length / catalogPageSize);
  const visibleCards = cards.slice(page * catalogPageSize, (page + 1) * catalogPageSize);
  return <>
    <header className="lp-intro screen-title">
      <BackLink href={libraryHref ?? modulesHref} label={libraryHref ? 'Voltar à biblioteca' : 'Voltar aos módulos'} />
      <h1>{group.name}</h1>
    </header>
    <div className="lp-card-controls">
      <input aria-label="Buscar por nome da carta" placeholder="Buscar por nome da carta" ref={search} type="search" value={query}
        onChange={event => { setQuery(event.target.value); setPage(0); }} />
      <div role="group" aria-label="Visualização do catálogo">
        <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Grade</button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</button>
      </div>
    </div>
    <p className="lp-card-count" role="status">{cards.length === 1 ? '1 carta' : `${cards.length} cartas`}</p>
    {cards.length === 0 ? <div className="lp-empty"><h2>Nenhuma carta encontrada.</h2>
      <p>Tente outro nome ou limpe a busca para ver todas as cartas deste grupo.</p>
      <button type="button" onClick={() => { setQuery(''); setPage(0); search.current?.focus(); }}>Limpar busca</button>
    </div> : <><ul className={`lp-card-results lp-card-results--${view}`}>
      {visibleCards.map(card => <li key={card.id}><a href={cardLink(card.id)}>
        <CatalogCardImage card={card} decorative lazy sizes={view === 'list' ? '32px' : '72px'} />
        <div><h2>{card.displayNamePtBR}</h2><p>{card.displayNumber}</p></div>
        {view === 'list' && <span aria-hidden="true">›</span>}
      </a></li>)}
    </ul>
    {pageCount > 1 && <div className="lp-pagination" role="group" aria-label="Páginas de cartas">
      <button type="button" aria-label="Página anterior" disabled={page === 0} onClick={() => setPage(page - 1)}>‹</button>
      <span aria-live="polite">{page + 1} de {pageCount}</span>
      <button type="button" aria-label="Próxima página" disabled={page === pageCount - 1} onClick={() => setPage(page + 1)}>›</button>
    </div>}
    </>}
  </>;
}

export function CardPresentationPage({ cardId, backLink, libraryHref }: {
  cardId: string; backLink: (id: CardGroupId) => string; libraryHref?: string;
}) {
  const card = catalogCards.find(item => item.id === cardId);
  if (!card) return <NotFound kind="card" libraryHref={libraryHref} />;
  const lessonId = card.lessonHref?.split('/').pop() ?? catalogLessonId(cardId);
  return <CardPresentation key={card.id} card={card} lessonId={lessonId} backHref={backLink(card.groupId)} />;
}

type LessonAccess = { kind: 'loading' | 'planned' } | { kind: 'error'; message: string } | { kind: 'available'; lesson: Lesson };

function CardPresentation({ card, lessonId, backHref }: { card: (typeof catalogCards)[number]; lessonId?: string; backHref: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [access, setAccess] = useState<LessonAccess>({ kind: lessonId ? 'loading' : 'planned' });
  const progressLessonId = lessonId && !minorArcanaLessonGroup(lessonId) ? lessonId : undefined;
  const [saved, setSaved] = useState(() => progressLessonId ? readStudyProgress(progressLessonId) : null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!progressLessonId) return;
    return watchStudyProgress(() => setSaved(readStudyProgress(progressLessonId)), progressLessonId);
  }, [progressLessonId]);
  useEffect(() => {
    if (!lessonId) return;
    const controller = new AbortController();
    void request(`/lessons/${lessonId}`, (value): value is Lesson => isLesson(value, lessonId), controller.signal)
      .then(lesson => { if (!controller.signal.aborted) setAccess({ kind: 'available', lesson }); })
      .catch(error => {
        if (controller.signal.aborted) return;
        const planned = error instanceof ApiError && error.status === 404 && error.code === 'LESSON_NOT_FOUND';
        setAccess(planned ? { kind: 'planned' } : {
          kind: 'error', message: apiAccessMessage(error) ?? 'Não foi possível verificar a disponibilidade da aula.',
        });
      });
    return () => controller.abort();
  }, [lessonId, attempt]);
  const group = getCardGroup(card.groupId)!;
  return <>
    <header className="lp-intro lp-card-title">
      <BackLink href={backHref} label={`Voltar a ${group.name}`} />
      <p>{group.name} · {card.displayNumber}</p>
      <h1>{card.displayNamePtBR}</h1>
    </header>
    <div className="lp-card-presentation">
      <div className="lp-card-art"><CatalogCardImage card={card} sizes="(min-width: 720px) 232px, 176px" retryable />
        <button ref={trigger} type="button" onClick={() => { setExpanded(true); dialog.current?.showModal(); }}>Ampliar carta</button>
      </div>
      <div className="lp-card-details">
        <p><strong>{card.artTitleEn}</strong></p>
        <p>Baralho autoral do Luna, inspirado no Waite–Smith.</p>
        <section className="lp-card-lesson" aria-labelledby="catalog-lesson-title">
          <h2 id="catalog-lesson-title">Aula</h2>
          {access.kind === 'available' && <>
            {access.lesson.objectives[0] && <p>{access.lesson.objectives[0]}</p>}
            <a className="lp-action" href={`/lessons/${access.lesson.id}`}>{lessonActionLabel(access.lesson, saved)}</a>
          </>}
          {access.kind === 'loading' && <p role="status">Verificando se a aula está disponível…</p>}
          {access.kind === 'planned' && <p role="status">A aula desta carta está em preparação.</p>}
          {access.kind === 'error' && <>
            <p role="status">{access.message}</p>
            <button type="button" onClick={() => { setAccess({ kind: 'loading' }); setAttempt(value => value + 1); }}>Tentar novamente</button>
          </>}
        </section>
      </div>
    </div>
    <dialog ref={dialog} className="lp-card-dialog" aria-labelledby="catalog-dialog-title"
      onClose={() => { setExpanded(false); trigger.current?.focus(); }}
      onCancel={event => { event.preventDefault(); dialog.current?.close(); }}>
      <div className="lp-dialog-heading"><h2 id="catalog-dialog-title">{card.displayNamePtBR}</h2>
         <button type="button" autoFocus onClick={() => dialog.current?.close()}>Fechar ampliação</button>
      </div>
      {expanded && <CatalogCardImage card={card} sizes={dialogSizes} />}
    </dialog>
  </>;
}
