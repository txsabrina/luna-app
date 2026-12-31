import { ContentShell } from '../../components/ContentShell/ContentShell';
import { CatalogCardImage } from './CatalogCardImage';
import { catalogCards } from './cards';
import { getCardGroup } from './cardSelectors';
import { foundationsModules } from './data';

export const libraryPath = '/preview/biblioteca';
const groups = foundationsModules.filter(group => group.cardCount);
const featuredCards = catalogCards.filter(card => card.id === 'major-00-fool' || card.id === 'major-01-magician');

export function LibraryPage() {
  return <ContentShell preview directory active="library">
    <div className="library-profile">
      <header className="lp-intro">
        <h1>Biblioteca</h1>
        <p>Consulte as {catalogCards.length} cartas do baralho Luna, sem precisar iniciar uma aula.</p>
      </header>
      <div className="library-profile-columns">
        <section aria-labelledby="library-groups">
          <h2 id="library-groups">Grupos de cartas</h2>
          <ul className="directory-list">{groups.map(group => {
            const sample = catalogCards.find(card => card.groupId === group.id);
            return <li key={group.id}>
              <a className="lp-tile-link" href={`${libraryPath}/modulos/${group.id}`}>
                {sample && <CatalogCardImage card={sample} decorative sizes="32px" />}
                <span><strong>{group.name}</strong><small>{group.cardCount} cartas</small></span>
                <span aria-hidden="true">›</span>
              </a>
            </li>;
          })}</ul>
        </section>
        <section aria-labelledby="library-cards">
          <h2 id="library-cards">Atalhos para cartas</h2>
          <ul className="directory-list">{featuredCards.map(card => <li key={card.id}>
            <a className="lp-tile-link" href={`${libraryPath}/cartas/${card.id}`}>
              <CatalogCardImage card={card} decorative sizes="32px" />
              <span><strong>{card.displayNamePtBR}</strong><small>{getCardGroup(card.groupId)?.name}</small></span>
              <span aria-hidden="true">›</span>
            </a>
          </li>)}</ul>
        </section>
      </div>
    </div>
  </ContentShell>;
}
