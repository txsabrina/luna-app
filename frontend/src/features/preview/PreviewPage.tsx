import { PreviewImage, RemotePreviewLink } from './PreviewElements';
import { CardCatalogPage, CardPresentationPage } from './CardCatalogPage';
import { TarotPages } from './TarotPages';
import { ContentShell } from '../../components/ContentShell/ContentShell';
import { BoardHome } from './BoardHome';
import { previewTrails } from './data';
import { cardHref, groupHref } from './cardSelectors';
import { LibraryPage, libraryPath } from './LibraryPage';
import { ProfilePage } from './ProfilePage';
import './preview.css';
import './library-profile.css';

export type PreviewPath = '/preview' | '/preview/trilhas' | '/preview/biblioteca' | '/preview/perfil' | '/preview/taro' | '/preview/taro/cartas-e-fundamentos' | `/preview/taro/cartas-e-fundamentos/modulos/${string}` | `/preview/taro/cartas/${string}` | `/preview/biblioteca/${'modulos' | 'cartas'}/${string}`;

export function PreviewPage({ path }: { path: PreviewPath }) {
  if (path === '/preview') return <BoardHome />;
  if (path === libraryPath) return <LibraryPage />;
  if (path === '/preview/perfil') return <ProfilePage />;
  const tarotPage = path === '/preview/taro' || path === '/preview/taro/cartas-e-fundamentos';
  const inLibrary = path.startsWith(`${libraryPath}/`);
  const catalogPrefix = inLibrary ? `${libraryPath}/modulos/` : '/preview/taro/cartas-e-fundamentos/modulos/';
  const cardPrefix = inLibrary ? `${libraryPath}/cartas/` : '/preview/taro/cartas/';
  const catalogPage = path.startsWith(catalogPrefix);
  const cardPage = path.startsWith(cardPrefix);
  const libraryHref = inLibrary ? libraryPath : undefined;
   return <ContentShell preview directory={tarotPage || catalogPage || cardPage || path === '/preview/trilhas'} active={inLibrary ? 'library' : 'trails'}>
       {catalogPage ? <CardCatalogPage key={path} groupId={path.slice(catalogPrefix.length)}
          libraryHref={libraryHref} cardLink={inLibrary ? id => `${cardPrefix}${id}` : cardHref} /> :
          cardPage ? <CardPresentationPage key={path} cardId={path.slice(cardPrefix.length)}
            libraryHref={libraryHref} backLink={inLibrary ? id => `${catalogPrefix}${id}` : groupHref} /> : tarotPage ? <TarotPages modulesPage={path === '/preview/taro/cartas-e-fundamentos'} /> : <>
        <header className="lp-intro">
            <h1>Trilhas</h1>
            <p>Escolha um assunto para explorar.</p>
        </header>
        <div className="directory-trails">
          {previewTrails.filter(trail => trail.coursesHref).map(trail => <article id={trail.id} key={trail.id}>
            <div className="directory-hero">
              <div><h2>{trail.name}</h2><p>{trail.description}</p></div>
              <PreviewImage src={trail.asset} size={trail.imageSize} label={trail.name} />
            </div>
            <div className="directory-actions">
              <a className="lp-action" href={trail.coursesHref}>Explorar os cursos</a>
              {trail.previewAvailable && <RemotePreviewLink />}
            </div>
          </article>)}
          <div className="directory-list">
            {previewTrails.filter(trail => !trail.coursesHref).map(trail => <article className="directory-row" id={trail.id} key={trail.id}>
              <PreviewImage src={trail.asset} size={trail.imageSize} label={trail.name} />
              <div><h2>{trail.name}</h2><p>{trail.plannedCourseCount} cursos planejados</p><small>{trail.status}</small></div>
            </article>)}
          </div>
        </div>
      </>}
  </ContentShell>;
}
