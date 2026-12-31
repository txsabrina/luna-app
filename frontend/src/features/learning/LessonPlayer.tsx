import { useEffect, useId, useRef, useState } from 'react';
import { LumeGuide } from '../../components/LumeGuide/LumeGuide';
import { CardViewer } from '../../components/CardViewer/CardViewer';
import type { Lesson, Observation } from './contracts';
import { firstStepsModulePath, foolLessonId, isFirstStepsLesson, minorArcanaLessonGroup, studyCardId } from './contracts';
import { cardHref, groupHref } from '../preview/cardSelectors';
import { catalogCards } from '../preview/cards';
import { CatalogCardImage } from '../preview/CatalogCardImage';
import { SingleChoiceStep } from './SingleChoiceStep';
import { ClassificationStep } from './ClassificationStep';
import { StudyStep } from './StudyStep';
import { readStudyProgress, resolveStudyProgress, writeStudyProgress } from './studyProgress';

const foolCard = catalogCards.find(card => card.id === 'major-00-fool')!;

function ObservationStep({ step, onNext, active, lessonPresentation }: {
  step: Observation; onNext: () => void; active: boolean; lessonPresentation: boolean;
}) {
  const [selected, setSelected] = useState('');
  return <>
    {active && <CardViewer cardId={step.cardId} alt={step.imageAlt} lessonPresentation={lessonPresentation} />}
    <fieldset className="answer-options">
      <legend>{step.instruction ?? 'Escolha o detalhe que chamou sua atenção. Não há resposta correta.'}</legend>
      {step.options.map(option => <label key={option.id}>
        <input type="radio" name={step.id} value={option.id} checked={selected === option.id}
          onChange={() => setSelected(option.id)} /><span>{option.label}</span>
      </label>)}
    </fieldset>
    <div role="status" aria-live="polite" aria-atomic="true">
      {selected && <p className="lesson-feedback">{step.options.find(option => option.id === selected)?.feedback}</p>}
    </div>
    <div className="observation-actions">
      {selected && <button type="button" onClick={onNext}>Continuar</button>}
      <button type="button" onClick={onNext}>Prefiro continuar observando</button>
    </div>
  </>;
}

export function LessonPlayer({ lesson, onReview }: { lesson: Lesson; onReview?: (lesson: Lesson) => void }) {
  const firstStepId = lesson.steps[0].id;
  const isFool = lesson.id === foolLessonId;
  const introductory = isFirstStepsLesson(lesson.id);
  const hasCardArtwork = !introductory || lesson.steps.some(item => item.type === 'study' && item.cardMode !== 'none');
  const cardId = studyCardId(lesson.id);
  const groupId = minorArcanaLessonGroup(lesson.id);
  const persistsProgress = cardId !== undefined && !groupId;
  const returnsToCard = !isFool && persistsProgress;
  const returnHref = returnsToCard ? cardHref(cardId)
    : groupId ? groupHref(groupId) : introductory ? firstStepsModulePath : '/modules/major-arcana';
  const partialMessage = lesson.partialCompletionMessage
    ?? 'Você chegou ao encerramento. Ainda há etapas que você pode explorar pelo mapa.';
  const [initialProgress] = useState(() => persistsProgress ? readStudyProgress(lesson.id) : null);
  const [progress, setProgress] = useState(() => {
    const restored = resolveStudyProgress(lesson, initialProgress);
    return restored.ending === 'completed' ? { ...restored, stepId: firstStepId } : restored;
  });
  const [saveEnabled, setSaveEnabled] = useState(true);
  const [hasSavedProgress, setHasSavedProgress] = useState(initialProgress !== null);
  const [storageNotice, setStorageNotice] = useState('');
  const [showEnding, setShowEnding] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const mapHeading = useRef<HTMLHeadingElement>(null);
  const restartDialog = useRef<HTMLDialogElement>(null);
  const restartButton = useRef<HTMLButtonElement>(null);
  const cancelRestartButton = useRef<HTMLButtonElement>(null);
  const restartTitle = useId();
  const restartDescription = useId();
  const mapId = useId();
  const [mapOpen, setMapOpen] = useState(false);
  const [navigationRequest, setNavigationRequest] = useState(0);
  const navigationTarget = useRef<'step' | 'map'>('step');
  const { stepId } = progress;
  const index = lesson.steps.findIndex(step => step.id === stepId);
  const step = lesson.steps[index];
  const completed = progress.ending === 'completed';
  const pathIndex = lesson.paths.findIndex(path => path.stepIds.includes(stepId));
  const path = lesson.paths[pathIndex];
  const nextPath = path.stepIds.at(-1) === stepId ? lesson.paths[pathIndex + 1] : undefined;
  const continueLabel = nextPath ? `Continuar para ${nextPath.title}` : undefined;
  const transition = isFool && stepId === '04-context' && nextPath
    ? { currentPath: path.title, nextPath: nextPath.title, pauseHref: returnHref }
    : undefined;
  useEffect(() => {
    if (!persistsProgress || !saveEnabled) return;
    const saved = writeStudyProgress(progress);
    // Write after the new step renders; report the storage result outside this effect.
    let current = true;
    queueMicrotask(() => {
      if (!current) return;
      if (saved) setHasSavedProgress(true);
      setStorageNotice(saved ? '' : 'Não foi possível salvar o progresso neste navegador.');
    });
    return () => { current = false; };
  }, [progress, saveEnabled, persistsProgress]);

  useEffect(() => {
    // Only explicit navigation moves focus, including a repeat selection of the same step.
    if (navigationRequest === 0) return;
    const target = navigationTarget.current === 'map' ? mapHeading.current : heading.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, [navigationRequest]);
  function showStep(ending = false) {
    navigationTarget.current = 'step';
    setShowEnding(ending);
    setMapOpen(false);
    setNavigationRequest(previous => previous + 1);
  }
  function openEndingMap() {
    navigationTarget.current = 'map';
    setMapOpen(true);
    setNavigationRequest(previous => previous + 1);
  }
  function navigate(id: string) {
    if (id !== stepId) {
      setProgress({ ...progress, stepId: id });
      setSaveEnabled(true);
    }
    showStep();
  }
  function move(direction: -1 | 1) {
    const next = lesson.steps[index + direction];
    if (direction < 0) {
      if (next) navigate(next.id);
      return;
    }

    const traversed = [...new Set([...progress.traversed, stepId])];
    const ending = next ? progress.ending : traversed.length === lesson.steps.length ? 'completed' : 'partial';
    setProgress({ ...progress, stepId: next?.id ?? stepId, traversed, ending });
    setSaveEnabled(true);
    showStep(!next);
  }
  function restart() {
    restartDialog.current?.close();
    if (!writeStudyProgress(null, lesson.id)) {
      setStorageNotice('Não foi possível apagar o progresso salvo neste navegador.');
      return;
    }
    setSaveEnabled(false);
    setHasSavedProgress(false);
    setStorageNotice('');
    setProgress(resolveStudyProgress(lesson, null));
    setAttempt(previous => previous + 1);
    showStep();
  }
  return <article className={`lesson-surface${isFool ? ' fool-lesson' : ''}`}>
    <h1>{lesson.title}</h1>
    <div className="lesson-navigation-summary">
      <p className="lesson-position">Etapa {index + 1} de {lesson.steps.length} · {path.title}</p>
      <button type="button" aria-expanded={mapOpen} aria-controls={mapId}
        className="lesson-map-toggle" aria-label={isFool ? undefined : mapOpen ? 'Fechar mapa das etapas' : 'Abrir mapa das etapas'}
        onClick={() => setMapOpen(previous => !previous)}>
        {isFool ? 'Mapa da aula' : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
        </svg>}
      </button>
      {isFool ? <div className="lesson-path-segments" aria-hidden="true">
        {lesson.paths.map(item => <span key={item.id} className={`lesson-path-segment${item.id === path.id ? ' is-current' : ''}`} />)}
      </div> : <progress className="lesson-meter" value={index + 1} max={lesson.steps.length} aria-label="Posição na aula" />}
    </div>
    <div id={mapId} className="lesson-map" hidden={!mapOpen}>
       {isFool && <h2 className="lesson-map-title" ref={mapHeading} tabIndex={-1}>Mapa da aula</h2>}
      <p>Navegue livremente. Visitar uma etapa não conclui as etapas ignoradas.</p>
      {lesson.paths.map((path, pathIndex) => <nav key={path.id} aria-label={`Caminho ${pathIndex + 1} — ${path.title}`}>
      <h2>Caminho {pathIndex + 1} — {path.title}</h2>
      <ol className="lesson-progress">{lesson.steps.map((item, position) =>
        path.stepIds.includes(item.id) && <li key={item.id}
          aria-current={!showEnding && item.id === stepId ? 'step' : undefined}>
          <button
            type="button"
            className="lesson-step-button"
            aria-current={!showEnding && item.id === stepId ? 'step' : undefined}
                        onClick={() => navigate(item.id)}
          >
            <span aria-hidden="true">
              {String(position + 1).padStart(2, '0')}
            </span>{' '}
            {item.title}
            {!showEnding && item.id === stepId && <span className="lesson-current-label">Etapa atual</span>}
            {isFool && progress.traversed.includes(item.id) && <span className="lesson-traversed-label">Percorrida</span>}
          </button>
        </li>)}</ol>
          </nav>)}
    </div>
     <h2 className="lesson-content-title" ref={heading} tabIndex={-1}>{showEnding
       ? isFool ? (completed ? 'O Louco concluído' : 'Encerramento parcial') : 'Encerramento da aula'
       : step.title}</h2>
     {showEnding ? <section className={isFool ? 'fool-ending' : undefined}>
       {isFool && <CatalogCardImage card={foolCard} decorative sizes="100px" />}
       <p>{completed ? lesson.completionMessage ?? 'Você percorreu os quatro caminhos de O Louco.' : partialMessage}</p>
       {isFool && !completed && <p>A ficha está disponível. Para continuar, escolha no mapa uma etapa que ainda não percorreu.</p>}
       <div className={isFool ? 'lesson-actions fool-panel-actions' : 'lesson-actions'}>
         {isFool && (completed ? onReview && <button type="button" onClick={() => onReview(lesson)}>Revisar O Louco</button>
           : <button type="button" onClick={openEndingMap}>Voltar ao mapa</button>)}
         <button type="button" onClick={() => navigate(lesson.steps.at(-1)!.id)}>Voltar à ficha</button>
         <button type="button" onClick={() => navigate(firstStepId)}>Revisitar a aula</button>
         {!isFool && completed && onReview && <button type="button" onClick={() => onReview(lesson)}>Revisar O Louco</button>}
        <a href={returnHref}>{returnsToCard ? 'Voltar à carta' : 'Voltar ao módulo'}</a>
      </div>
    </section> : <>
      {step.lume && <LumeGuide guide={step.lume} />}
      {(step.type === 'single-choice' || step.type === 'classification') && <div className="lesson-reading">
        {step.paragraphs?.map((text, index) => <p key={index}>{text}</p>)}
        {step.type === 'classification' && step.note && <p>{step.note}</p>}
      </div>}
      {lesson.steps.map(item => <div key={`${attempt}-${item.id}`} hidden={item.id !== stepId}>
        {item.type === 'observation' && <ObservationStep step={item} active={item.id === stepId}
          lessonPresentation={isFool} onNext={() => move(1)} />}
        {item.type === 'single-choice' && <SingleChoiceStep step={item} lessonId={lesson.id}
          active={item.id === stepId} version={lesson.contentVersion} onNext={() => move(1)}
          continueLabel={item.id === stepId ? continueLabel : undefined} transition={item.id === stepId ? transition : undefined} />}
        {item.type === 'classification' && <ClassificationStep step={item} lessonId={lesson.id}
          active={item.id === stepId} version={lesson.contentVersion} onNext={() => move(1)}
          continueLabel={item.id === stepId && !isFool ? continueLabel : undefined} />}
         {item.type === 'study' && <StudyStep step={item} active={item.id === stepId} onNext={() => move(1)}
           lessonPresentation={isFool} summary={isFool && item.id === '20-summary'} continueLabel={item.id === stepId ? continueLabel : undefined} />}
      </div>)}
      <div key={`${attempt}-${step.id}`} className="lesson-reading">
        {step.type === 'explanation' && <>
          {step.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          <button type="button" onClick={() => move(1)}>{step.cta}</button>
        </>}
                {step.type === 'exploration' && <>
          <div className="lesson-exploration">
            <CardViewer cardId={step.cardId} alt={step.imageAlt} lessonPresentation={isFool} />
            <div>
              {step.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
              <ul className="lesson-symbols">{step.symbols.map(symbol => <li key={symbol.id}><details>
                <summary>{symbol.label}</summary>
                <p><strong>Observação:</strong> {symbol.observation}</p>
                <p><strong>Interpretação possível:</strong> {symbol.interpretation}</p>
              </details></li>)}</ul>
              {step.reflection && <p><strong>Reflexão mental:</strong> {step.reflection}</p>}
            </div>
          </div>
          <button className="lesson-continue" type="button" onClick={() => move(1)}>Continuar investigando</button>
        </>}
      </div>
      <div className="lesson-actions">
        {index > 0 && <button type="button" onClick={() => move(-1)}>Etapa anterior</button>}
        <a className="lesson-pause" href={returnHref}>{returnsToCard ? 'Pausar e voltar à carta' : 'Pausar e voltar ao módulo'}</a>
      </div>
    </>}
    {hasSavedProgress && <div className="lesson-actions">
      <button className="lesson-restart" ref={restartButton} type="button" onClick={() => {
        restartDialog.current?.showModal();
        cancelRestartButton.current?.focus();
      }}>
        Recomeçar do início
      </button>
    </div>}
    {persistsProgress && <dialog className="lesson-restart-dialog" ref={restartDialog} aria-labelledby={restartTitle} aria-describedby={restartDescription}
      onClose={() => restartButton.current?.focus()}>
      <h2 id={restartTitle}>{isFool ? 'Recomeçar O Louco?' : `Recomeçar a aula “${lesson.title}”?`}</h2>
      <p id={restartDescription}>Isso apaga o progresso salvo desta aula neste navegador.</p>
      <div className="lesson-actions">
        <button ref={cancelRestartButton} type="button" onClick={() => restartDialog.current?.close()}>Cancelar</button>
        <button type="button" onClick={restart}>Recomeçar do início</button>
      </div>
    </dialog>}
    <p className="study-session-note" aria-live="polite" hidden={!storageNotice}>{storageNotice}</p>
    <details className="lesson-objectives"><summary>Objetivos da aula</summary><ul>{lesson.objectives.map(objective => <li key={objective}>{objective}</li>)}</ul></details>
    {hasCardArtwork && <details className="lesson-editorial"><summary>Sobre a carta e esta aula</summary>
      <p><strong>Imagem:</strong> Baralho autoral do Luna, inspirado no Waite–Smith.</p>
      {isFool && <p>Observar descreve a imagem. Abertura, começo e espontaneidade são o recorte interpretativo desta aula, não um significado universal, diagnóstico ou previsão.</p>}
      <p>A procedência detalhada, autoria nominal e condições de uso da arte autoral ainda precisam ser documentadas. Não usamos imagens dos prints Astra.</p>
    </details>}
  </article>;
}
