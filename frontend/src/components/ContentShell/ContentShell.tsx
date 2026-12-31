import type { ReactNode } from 'react';
import { BackLink } from './BackLink';
import { BottomNavigation, type AppTab } from './BottomNavigation';
import './content-shell.css';
import './study-directory.css';


function Star({ small = false }: { small?: boolean }) {
  return <svg className={small ? 'content-star content-star-small' : 'content-star'} viewBox="0 0 20 24"
    aria-hidden="true" focusable="false"><path d="m10 0 2.5 9L20 12l-7.5 2.5L10 24l-2.5-9.5L0 12l7.5-3Z" fill="currentColor" /></svg>;
}


export function ContentShell({ children, preview = false, study = false, review = false, directory = false, moduleLink, active = 'trails' }: {
  children: ReactNode; preview?: boolean; study?: boolean; review?: boolean;
  directory?: boolean;
  moduleLink?: { href: string; label: string };
  active?: AppTab | null;
}) {
 return <div className={`content-shell ${preview ? 'local-preview' : 'content-api'}${study ? ' study-shell' : ''}${directory ? ' study-directory' : ''}`}>
 <div className="content-app">
 <a className="content-skip" href="#preview-content">Ir para o conteúdo</a>
       <header className="content-header">
        {study ? <BackLink href={review ? '/preview' : moduleLink?.href ?? '/modules/major-arcana'}
          label={review ? 'Voltar ao início' : moduleLink?.label ?? 'Arcanos Maiores'} /> :
          <div className="content-stars"><Star small /><Star /></div>}
        <a className="content-brand" href="/preview" aria-label="Luna — Início">
          <svg className="content-moon" viewBox="0 0 48 56" aria-hidden="true" focusable="false">
            <path d="M38 3C4-7-9 46 26 53c9 2 17-2 21-9C9 57 8 7 38 3Z" fill="currentColor" />
          </svg>
          <span>LUNA</span>
        </a>
        <div className="content-stars content-stars-end"><Star /><Star small /></div>
      </header>
 <main className="lp-main" id="preview-content" tabIndex={-1}>{children}</main>
  <BottomNavigation active={active} />
 </div></div>;
}
