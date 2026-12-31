import { useEffect, useState } from 'react';
import { request } from '../learning/api';
import { foolContentVersion, foolReviewPath, foolStepCount, isLesson } from '../learning/contracts';
import type { Lesson } from '../learning/contracts';
import { readStudyProgress, resolveStudyProgress, watchStudyProgress } from '../learning/studyProgress';
import { CatalogCardImage } from './CatalogCardImage';
import { PreviewImage } from './PreviewElements';
import { catalogCards } from './cards';
import { previewTrails, remotePreview } from './data';
import { BottomNavigation } from '../../components/ContentShell/BottomNavigation';
import './board-home.css';

function Star({ small = false }: { small?: boolean }) {
  return <svg className={small ? 'bh-star bh-star-small' : 'bh-star'} viewBox="0 0 20 24"
    aria-hidden="true" focusable="false"><path d="m10 0 2.5 9L20 12l-7.5 2.5L10 24l-2.5-9.5L0 12l7.5-3Z" fill="currentColor" /></svg>;
}

const fool = catalogCards.find(card => card.id === 'major-00-fool')!;

export function BoardHome() {
  const [saved, setSaved] = useState(readStudyProgress);
  const [lesson, setLesson] = useState<Lesson>();
  useEffect(() => watchStudyProgress(() => setSaved(readStudyProgress())), []);

  const hasProgress = saved !== null;
  useEffect(() => {
    if (!hasProgress) return;
    const controller = new AbortController();
    void request(remotePreview.href, isLesson, controller.signal).then(data => {
      if (!controller.signal.aborted) setLesson(data);
    }).catch(() => { /* The home and its study link work without the optional detail. */ });
    return () => controller.abort();
  }, [hasProgress]);

  const restored = lesson && saved ? resolveStudyProgress(lesson, saved) : null;
  const completed = restored ? restored.ending === 'completed' : saved?.ending === 'completed'
    && saved.contentVersion === foolContentVersion && saved.traversed.length === foolStepCount;
  const canResume = saved && (!restored || restored.stepId === saved.stepId || restored.traversed.length > 0);
  const activityTitle = completed ? 'Revisitar O Louco' : canResume ? 'Retomar O Louco' : remotePreview.title;
  let position: string | undefined;
  if (!completed && lesson && saved?.contentVersion === lesson.contentVersion) {
    const index = lesson.steps.findIndex(step => step.id === saved.stepId);
    const path = lesson.paths.find(path => path.stepIds.includes(saved.stepId));
    if (index >= 0 && path) position = `Etapa ${index + 1} de ${lesson.steps.length} · ${path.title}`;
  }
  return <div className="board-home">
    <div className="bh-app">
      <a className="bh-skip" href="#home-content">Ir para o conteúdo</a>
      <header className="bh-header">
        <div className="bh-stars"><Star small /><Star /></div>
        <a className="bh-brand" href="/preview" aria-label="Luna — Início">
          <svg className="bh-moon" viewBox="0 0 48 56" aria-hidden="true" focusable="false">
            <path d="M38 3C4-7-9 46 26 53c9 2 17-2 21-9C9 57 8 7 38 3Z" fill="currentColor" />
          </svg>
          <span>LUNA</span>
        </a>
        <div className="bh-stars bh-stars-end"><Star /><Star small /></div>
      </header>

      <main className="bh-main" id="home-content" tabIndex={-1}>
        <section className="bh-greeting" aria-label="Mensagem da Lume">
          <div className="bh-portrait"><PreviewImage src="/assets/lume/lume-home-approved.png" size={768} label="Lume" /></div>
          <h1>Uma descoberta de cada vez.</h1>
        </section>

        <section className="bh-activity" aria-label="Aula de O Louco">
          <a className="bh-activity-link" href={remotePreview.href} aria-labelledby="home-activity-title"
            aria-describedby={position ? 'home-activity-position' : undefined}>
            <div className="bh-fool"><CatalogCardImage card={fool} decorative sizes="48px" /></div>
            <div><span className="bh-activity-title" id="home-activity-title">{activityTitle}</span>
              {position && <p className="bh-api-note" id="home-activity-position">{position}</p>}
              <span className="bh-badge">Aula disponível</span>
            </div>
          </a>
          {restored?.ending === 'completed' && <a className="bh-review-link" href={foolReviewPath}>Revisar O Louco</a>}
        </section>

        <nav className="bh-trails" aria-label="Trilhas de conhecimento">
          <ul>{previewTrails.map(trail => <li key={trail.id}>
            <a href={trail.coursesHref ?? `/preview/trilhas#${trail.id}`}>
              <PreviewImage src={trail.asset} size={trail.imageSize} label={trail.name} className={`bh-medallion bh-art-${trail.id}`} />
              <span>{trail.homeLabel}</span>
            </a>
          </li>)}</ul>
        </nav>

        <section className="bh-destinations" aria-labelledby="destinations-title">
          <h2 id="destinations-title">Destinações</h2>
          <ul>{previewTrails.map(trail => {
            const content = <>
              <PreviewImage src={trail.destinationAsset} size={1024} label={trail.name} className="bh-destination-art" />
              <span className="bh-course-count">{trail.plannedCourseCount} cursos</span>
              <span className="bh-badge">Planejamento</span>
            </>;
            return <li key={trail.id}>
              {trail.coursesHref ? <a className="bh-destination" href={trail.coursesHref}
                aria-label={`${trail.homeLabel}: ${trail.plannedCourseCount} cursos planejados. Explorar estrutura.`}>{content}</a> :
                <div className="bh-destination" role="group" aria-label={`${trail.homeLabel}: ${trail.plannedCourseCount} cursos planejados, em preparação.`}>{content}</div>}
            </li>;
          })}</ul>
        </section>
      </main>

      <BottomNavigation active="home" />
    </div>
  </div>;
}
