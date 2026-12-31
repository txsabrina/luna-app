import { useState } from 'react';
import { CardViewer } from '../../components/CardViewer/CardViewer';
import { CatalogCardImage } from '../preview/CatalogCardImage';
import { catalogCards } from '../preview/cards';
import type { Study } from './contracts';

export function StudyReading({ step }: { step: Study }) {
  return <>
    {step.paragraphs.map((text, index) => <p className="study-text" key={index}>{text}</p>)}
    {step.blocks.map((block, index) => block.collapsible ? <details className="study-support" key={index}>
      <summary>{block.label}</summary>
      {block.paragraphs.map((text, index) => <p className="study-text" key={index}>{text}</p>)}
    </details> : <div className="study-support" key={index}>
      {block.label && <h3>{block.label}</h3>}
      {block.paragraphs.map((text, index) => <p className="study-text" key={index}>{text}</p>)}
    </div>)}
  </>;
}

const foolCard = catalogCards.find(card => card.id === 'major-00-fool')!;

export function FoolSummary({ step }: { step: Study }) {
  return <div className="fool-summary">
    <CatalogCardImage card={foolCard} sizes="(min-width: 720px) 144px, 112px" />
    <div className="lesson-reading">
      <StudyReading step={step} />
      {step.reflection && <p className="study-text">{step.reflection}</p>}
    </div>
  </div>;
}

/** Unassessed study: revealing, rotating or opening support is always optional. */
export function StudyStep({ step, active, onNext, continueLabel, lessonPresentation = false, summary = false }: {
  step: Study; active: boolean; onNext: () => void; continueLabel?: string; lessonPresentation?: boolean; summary?: boolean;
}) {
  const [revealed, setRevealed] = useState(false);
  const [inverted, setInverted] = useState(false);
  if (summary) return <>
    {active && <FoolSummary step={step} />}
    <div className="lesson-actions fool-panel-actions"><button type="button" onClick={onNext}>{continueLabel ?? step.cta}</button></div>
  </>;
  return <div className="lesson-reading">
    <StudyReading step={step} />
    {step.cardMode === 'reveal' && !revealed && <>
      {lessonPresentation && <p className="lesson-card-reveal"><strong>Carta fechada.</strong> A reflexão é mental e opcional.</p>}
      <button className={lessonPresentation ? 'lesson-reveal-button' : undefined} type="button" onClick={() => setRevealed(true)}>Revelar a carta</button>
    </>}
    {active && step.cardMode !== 'none' && (step.cardMode !== 'reveal' || revealed)
      && <CardViewer cardId={step.cardId!} alt={step.imageAlt!} inverted={inverted} lessonPresentation={lessonPresentation} />}
    {step.cardMode === 'rotate' && <button type="button" aria-pressed={inverted} onClick={() => setInverted(value => !value)}>
      {inverted ? 'Voltar à posição normal' : 'Inverter para observar'}
    </button>}
    {revealed && step.afterReveal?.map((text, index) => <p className="study-text" key={index}>{text}</p>)}
    {step.reflection && <p className="study-text">{step.reflection}</p>}
    <div className="lesson-actions"><button type="button" onClick={onNext}>{continueLabel ?? step.cta}</button></div>
  </div>;
}
