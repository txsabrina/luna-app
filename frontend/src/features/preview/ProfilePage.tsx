import { useEffect, useState } from 'react';
import { ContentShell } from '../../components/ContentShell/ContentShell';
import { apiAccessMessage, request } from '../learning/api';
import { foolContentVersion, foolLessonPath, isLesson } from '../learning/contracts';
import type { Lesson } from '../learning/contracts';
import { readStudyProgress, resolveStudyProgress, watchStudyProgress } from '../learning/studyProgress';
import { CatalogCardImage } from './CatalogCardImage';
import { catalogCards } from './cards';
import { remotePreview } from './data';
import { RemotePreviewLink } from './PreviewElements';

const fool = catalogCards.find(card => card.id === 'major-00-fool')!;
type LessonCheck = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; lesson: Lesson };

export function ProfilePage() {
  const [saved, setSaved] = useState(readStudyProgress);
  const [check, setCheck] = useState<LessonCheck>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const compatible = saved?.contentVersion === foolContentVersion;
  useEffect(() => watchStudyProgress(() => setSaved(readStudyProgress())), []);
  useEffect(() => {
    if (!compatible) return;
    const controller = new AbortController();
    void request(foolLessonPath, isLesson, controller.signal).then(lesson => {
      if (!controller.signal.aborted) setCheck({ kind: 'ready', lesson });
    }).catch(error => {
      if (!controller.signal.aborted) setCheck({ kind: 'error', message: apiAccessMessage(error) ?? 'Não foi possível conferir o progresso agora.' });
    });
    return () => controller.abort();
  }, [compatible, attempt]);

  let message = 'Nenhum progresso confirmado neste navegador.';
  let action = saved ? 'Abrir O Louco' : remotePreview.title;
  if (compatible && check.kind === 'ready') {
    const { lesson } = check;
    const restored = resolveStudyProgress(lesson, saved);
    const index = lesson.steps.findIndex(step => step.id === saved.stepId);
    const path = lesson.paths.find(path => path.stepIds.includes(saved.stepId));
    if (restored.ending === 'completed') {
      message = 'Aula concluída neste navegador.';
      action = 'Revisitar O Louco';
    } else if (index >= 0 && path) {
      message = `Etapa ${index + 1} de ${lesson.steps.length} · ${path.title}`;
      action = 'Retomar O Louco';
    } else if (restored.traversed.length > 0) {
      message = 'Há etapas percorridas, mas não foi possível confirmar onde você parou.';
      action = 'Retomar O Louco';
    }
  }
  const checking = compatible && check.kind === 'loading';
  const failed = compatible && check.kind === 'error';

  return <ContentShell preview directory active="profile">
    <div className="library-profile">
      <header className="lp-intro"><h1>Perfil</h1></header>
      <div className="library-profile-columns">
        <section className="profile-panel profile-study" aria-labelledby="profile-study">
          <h2 id="profile-study">Meu estudo</h2>
          <div className="profile-study-detail">
            <CatalogCardImage card={fool} decorative sizes="44px" />
            <div><h3>O Louco</h3><p role="status">{checking ? 'Conferindo o progresso…'
              : failed ? check.message : message}</p></div>
          </div>
          <div className="profile-actions">
            <RemotePreviewLink label={action} />
            {failed && <button type="button" onClick={() => {
              setCheck({ kind: 'loading' });
              setAttempt(previous => previous + 1);
            }}>Tentar novamente</button>}
          </div>
        </section>
        <section className="profile-panel profile-browser" aria-labelledby="profile-browser">
          <h2 id="profile-browser">Dados deste navegador</h2>
          <p>O progresso de O Louco fica no navegador e no endereço em que você estuda. Ao trocar de navegador, dispositivo ou endereço, este registro não acompanha você.</p>
        </section>
      </div>
    </div>
  </ContentShell>;
}
