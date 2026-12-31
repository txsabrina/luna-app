import { catalogCards } from './cards';
import { CatalogCardImage } from './CatalogCardImage';
import { modulesHref } from './cardSelectors';
import { foundationsModules, previewTrails, tarotCourses } from './data';
import { PreviewImage, RemotePreviewLink } from './PreviewElements';
import { firstStepsModulePath } from '../learning/contracts';
import { BackLink } from '../../components/ContentShell/BackLink';
import { GuidedEntry } from '../guided/GuidedTarot';

const tarot = previewTrails.find(trail => trail.id === 'tarot')!;

export function TarotPages({ modulesPage }: { modulesPage: boolean }) {
  return <>
    <header className="lp-intro">
      <BackLink href={modulesPage ? '/preview/taro' : '/preview/trilhas'}
        label={modulesPage ? 'Voltar aos cursos de Tarô' : 'Voltar às trilhas'} />
      {modulesPage ? <><h1>Cartas e fundamentos</h1><p>Explore os módulos na ordem que preferir.</p></> :
        <div className="directory-hero">
          <div><h1>Cursos de Tarô</h1><p>{tarot.plannedCourseCount} cursos planejados</p></div>
          <PreviewImage src={tarot.destinationAsset} size={1024} label={tarot.name} />
        </div>}
    </header>
    {modulesPage ? <>
      <ul className="directory-list directory-modules">{foundationsModules.map(module => {
        const card = catalogCards.find(card => card.groupId === module.id);
        return <li key={module.id}>
          <a className="lp-tile-link" href={module.cardCount ? `${modulesHref}/modulos/${module.id}` : firstStepsModulePath}>
            {card ? <CatalogCardImage decorative lazy sizes="32px" card={card} /> :
              <svg viewBox="0 0 32 56" aria-hidden="true"><rect x="1" y="5" width="21" height="36" rx="3" fill="none" stroke="currentColor"/><rect x="10" y="13" width="21" height="36" rx="3" fill="none" stroke="currentColor"/></svg>}
            <span><strong>{module.name}</strong><small>{module.cardCount ? `${module.cardCount} cartas` : '3 aulas opcionais'}</small></span>
            <span aria-hidden="true">›</span>
          </a>
        </li>;
      })}</ul>
      <RemotePreviewLink label="Abrir aula de O Louco" />
    </> : <>
      <div className="directory-list directory-options">
        {tarotCourses.filter(course => course.modulesHref).map(course => <article className="directory-option" key={course.id}>
          <div className="directory-option-content">
            <div className="content-thumbnail" aria-hidden="true">
              <CatalogCardImage decorative lazy sizes="48px" card={catalogCards[0]} />
            </div>
            <div>
              <h2>{course.name}</h2>
              <p>Catálogo livre · {foundationsModules.length} módulos</p>
              <a className="lp-inline-action" href={course.modulesHref}>Ver módulos</a>
            </div>
          </div>
        </article>)}
        <GuidedEntry />
      </div>
      <section aria-labelledby="planned-tarot-courses">
        <h2 id="planned-tarot-courses">Cursos em preparação</h2>
        <ul className="directory-list">
          {tarotCourses.map((item, index) => !item.modulesHref && <li className="directory-row" key={item.id}>
            <div className={`content-thumbnail content-thumbnail--${index}`} aria-hidden="true">
              <CatalogCardImage decorative lazy sizes="48px" card={catalogCards[index === 3 ? 1 : 0]} />
              {index >= 2 && <CatalogCardImage decorative lazy sizes="24px" card={catalogCards[2]} />}
            </div>
            <div><h3>{item.name}</h3><p>{item.status}</p></div>
          </li>)}
        </ul>
      </section>
    </>}
  </>;
}
