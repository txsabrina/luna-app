import { useEffect, useRef, useState } from 'react';
import { apiAccessMessage, request } from './api';
import { foolLessonId, isEvaluation } from './contracts';
import type { Evaluation, SingleChoice } from './contracts';

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; message: string }
  | { kind: 'success'; result: Evaluation };

export function SingleChoiceStep({ lessonId, version, step, onNext, active = true, continueLabel = 'Continuar', transition }: {
  lessonId: string; version: number; step: SingleChoice; onNext: () => void; active?: boolean; continueLabel?: string;
  transition?: { currentPath: string; nextPath: string; pauseHref: string };
}) {
  const [selected, setSelected] = useState('');
  const [state, setState] = useState<State>({ kind: 'idle' });
  const pending = useRef<AbortController | null>(null);
  const firstOption = useRef<HTMLInputElement>(null);
  useEffect(() => () => { pending.current?.abort(); }, [active]);

  async function confirm() {
    if (!selected || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setState({ kind: 'loading' });
    try {
      const result = await request(
        `/lessons/${encodeURIComponent(lessonId)}/steps/${encodeURIComponent(step.id)}/evaluate`,
        isEvaluation, controller.signal, { contentVersion: version, selectedOptionId: selected },
      );
      if (!step.options.some(option => option.id === result.expectedOptionId))
        throw new Error('A avaliação recebida não corresponde à etapa.');
      if (!controller.signal.aborted) setState({ kind: 'success', result });
    } catch (error) {
      if (!controller.signal.aborted) setState({ kind: 'error', message: apiAccessMessage(error) ?? (error instanceof Error
        ? error.message : 'Não foi possível avaliar. Tente novamente.') });
    } finally {
      if (controller.signal.aborted) setState({ kind: 'idle' });
      if (pending.current === controller) pending.current = null;
    }
  }
  const evaluated = state.kind === 'success';
  const isFool = lessonId === foolLessonId;
  return <>
    <fieldset disabled={state.kind === 'loading' || evaluated} className="answer-options">
      <legend>{step.question}</legend>
      {step.options.map((option, index) => <label key={option.id}>
        <input ref={index === 0 ? firstOption : undefined} type="radio" name={step.id}
          value={option.id} checked={selected === option.id}
          onChange={() => { setSelected(option.id); setState({ kind: 'idle' }); }} />
         <span>{option.label}{isFool && selected === option.id &&
           <small className="lesson-selected" aria-hidden="true">Selecionada</small>}</span>
      </label>)}
    </fieldset>
    {!evaluated && <button type="button" disabled={!selected || state.kind === 'loading'}
      onClick={() => void confirm()}>
      {state.kind === 'loading' ? 'Avaliando…' : state.kind === 'error' ? 'Tentar avaliação novamente' : 'Conferir'}
    </button>}
    <div role="status" aria-live="polite" aria-atomic="true">
       {state.kind === 'loading' && <p className="lesson-checking">Consultando a avaliação…</p>}
       {state.kind === 'error' && <p className={isFool ? 'lesson-check-error' : 'lesson-feedback'}>
         {isFool && <strong>Não foi possível conferir a resposta. </strong>}
         {state.message} Sua seleção foi preservada.
       </p>}
       {state.kind === 'success' && <section className="lesson-feedback" data-correct={state.result.correct}>
        <h3>{state.result.correct ? 'Resposta esperada selecionada' : 'Vamos comparar as possibilidades'}</h3>
        <p>{state.result.selectedOptionFeedback}</p>
        <p><span aria-hidden="true">✓ </span><strong>Resposta esperada:</strong> {step.options.find(option => option.id === state.result.expectedOptionId)?.label}</p>
        {state.result.explanation && <p>{state.result.explanation}</p>}
      </section>}
    </div>
    {state.kind === 'success' && <>
      {transition && <div className="lesson-transition">
        <h3>Um bom ponto para pausar</h3>
        <p>{transition.currentPath} → {transition.nextPath}</p>
        <div className="lesson-actions">
          <button type="button" onClick={onNext}>{continueLabel}</button>
          <a href={transition.pauseHref}>Pausar e voltar ao módulo</a>
        </div>
      </div>}
      <div className="lesson-actions">
        <button type="button" onClick={() => {
          setState({ kind: 'idle' }); firstOption.current?.focus();
        }}>Tentar novamente</button>
        {!transition && <button type="button" onClick={onNext}>{continueLabel}</button>}
      </div>
    </>}
  </>;
}
