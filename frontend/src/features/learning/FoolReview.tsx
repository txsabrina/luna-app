import { useEffect, useRef, useState } from 'react';
import { CardViewer } from '../../components/CardViewer/CardViewer';
import { LumeGuide } from '../../components/LumeGuide/LumeGuide';
import { apiAccessMessage, request } from './api';
import { foolLessonPath, isLesson } from './contracts';
import type { Lesson, Study } from './contracts';
import { foolReviewTitle, readingComment, readingExample, readings, revealComment, reviewActivities } from './foolReviewContent';
import { FoolSummary } from './StudyStep';
import { readStudyProgress, resolveStudyProgress, watchStudyProgress } from './studyProgress';
import './learning.css';

type ReviewAccess = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; lesson: Lesson };

function FoolReviewActivities({ summary, imageAlt }: { summary: Study; imageAlt: string }) {
  const [activity, setActivity] = useState<0 | 1 | 2>(0);
  const [revealed, setRevealed] = useState(false);
  const [selection, setSelection] = useState('');
  const [comment, setComment] = useState(false);
  const [consulting, setConsulting] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const revealFeedback = useRef<HTMLParagraphElement>(null);
  const { title, message } = reviewActivities[activity];

  useEffect(() => {
    if (activity === 0) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, [activity, consulting]);
  useEffect(() => {
    if (revealed) revealFeedback.current?.focus();
  }, [revealed]);

  return <>
    {!consulting && <p className="lesson-position">Atividade {activity + 1} de {reviewActivities.length}</p>}
    <h2 className="lesson-content-title" ref={heading} tabIndex={-1}>{consulting ? summary.title : title}</h2>
    {consulting ? <>
      {summary.lume && <LumeGuide guide={summary.lume} />}
      <FoolSummary step={summary} />
      <div className="lesson-actions fool-panel-actions"><button type="button" onClick={() => setConsulting(false)}>Voltar à atividade</button></div>
    </> : <>
      <LumeGuide guide={{ mood: 'curious', message }} />
      <div className={`review-activity${activity !== 0 || revealed ? ' review-activity-with-art' : ''}`}>
        {(activity !== 0 || revealed) && <CardViewer cardId="major-00-fool" alt={imageAlt} lessonPresentation />}
        <div className="lesson-reading">
          {activity === 0 && (revealed ? <>
            <p className="lesson-feedback" ref={revealFeedback} tabIndex={-1}>{revealComment}</p>
            <button type="button" onClick={() => setActivity(1)}>Continuar</button>
          </> : <>
            <p className="review-closed-card">Carta fechada</p>
            <button type="button" onClick={() => setRevealed(true)}>Revelar a carta</button>
          </>)}
          {activity === 1 && <>
            <fieldset className="answer-options" disabled={comment}>
              <legend>Qual leitura responde mais diretamente à pergunta?</legend>
              {readings.map(reading => <label key={reading.id}>
                <input type="radio" name="fool-review-reading" checked={selection === reading.id} onChange={() => setSelection(reading.id)} />
                <span><strong>{reading.label}:</strong> {reading.text}</span>
              </label>)}
            </fieldset>
            <div aria-live="polite">{comment && <p className="lesson-feedback">{readingComment}</p>}</div>
            {comment ? <button type="button" onClick={() => setActivity(2)}>Continuar</button>
              : <button type="button" disabled={!selection} onClick={() => setComment(true)}>Ver comentário</button>}
          </>}
          {activity === 2 && <>
            <p>Escolha mentalmente um detalhe da imagem e complete:</p>
            <p className="study-text">{'Eu vejo…\nIsso pode sugerir…\nPara essa pergunta, eu pensaria em…'}</p>
            <details className="study-support"><summary>Ver um exemplo</summary><p>{readingExample}</p></details>
            <div className="lesson-actions fool-panel-actions">
              <button type="button" onClick={() => setConsulting(true)}>Consultar a ficha de O Louco</button>
              <a href="/preview">Voltar ao início</a>
            </div>
          </>}
        </div>
      </div>
    </>}
  </>;
}

export function FoolReview({ sessionLesson }: { sessionLesson?: Lesson }) {
  const [attempt, setAttempt] = useState(0);
  const [opening, setOpening] = useState(0);
  const [saved, setSaved] = useState(readStudyProgress);
  const [access, setAccess] = useState<ReviewAccess>({ kind: 'loading' });
  useEffect(() => watchStudyProgress(() => setSaved(readStudyProgress())), []);
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) setOpening(previous => previous + 1);
    }
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const mayHaveAccess = saved?.ending === 'completed';
  useEffect(() => {
    if (sessionLesson || !mayHaveAccess) return;
    const controller = new AbortController();
    void request(foolLessonPath, isLesson, controller.signal).then(lesson => {
      if (!controller.signal.aborted) setAccess({ kind: 'ready', lesson });
    }).catch(error => {
      if (!controller.signal.aborted) setAccess({ kind: 'error', message: apiAccessMessage(error) ?? 'Não foi possível carregar a revisão.' });
    });
    return () => controller.abort();
  }, [sessionLesson, mayHaveAccess, attempt]);

  const loadedLesson = access.kind === 'ready' ? access.lesson : undefined;
  const validCompletion = loadedLesson && resolveStudyProgress(loadedLesson, saved).ending === 'completed';
  const lesson = sessionLesson ?? (validCompletion ? loadedLesson : undefined);
  const summary = lesson?.steps.find(step => step.id === '20-summary');
  const observation = lesson?.steps.find(step => step.type === 'observation');

  return <section className="learning-page"><article className="lesson-surface fool-review">
    <h1>{foolReviewTitle}</h1>
    {summary?.type === 'study' && observation ? <FoolReviewActivities key={opening} summary={summary} imageAlt={observation.imageAlt} />
      : !sessionLesson && mayHaveAccess && access.kind === 'loading' ? <p className="notice" role="status">Carregando a revisão…</p>
      : <section className="notice review-access">
        {lesson || (mayHaveAccess && access.kind === 'error') ? <>
           <p role="alert">{!lesson && access.kind === 'error' ? access.message : 'Não foi possível carregar a revisão.'}</p>
          <div className="lesson-actions fool-panel-actions">
            {!lesson && <button type="button" onClick={() => { setAccess({ kind: 'loading' }); setAttempt(previous => previous + 1); }}>Tentar novamente</button>}
            <a href="/preview">Voltar ao início</a>
          </div>
        </> : <>
          <h2>Revisão após a conclusão</h2>
          <p>Conclua a aula de O Louco para abrir a revisão.</p>
          <div className="lesson-actions fool-panel-actions"><a href="/preview">Voltar ao início</a></div>
        </>}
      </section>}
  </article></section>;
}
