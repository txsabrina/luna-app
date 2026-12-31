import './bottom-navigation.css';

const tabs = [
  { id: 'home', href: '/preview', label: 'Início', icon: 'm3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10' },
  { id: 'trails', href: '/preview/trilhas', label: 'Trilhas', icon: 'M6 17c-5-8 15 2 12-11M7 5l3 3-3 3-3-3Z M7 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm13-15a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z' },
  { id: 'library', href: '/preview/biblioteca', label: 'Biblioteca', icon: 'M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15' },
  { id: 'profile', href: '/preview/perfil', label: 'Perfil', icon: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2c0-6 16-6 16 0v2Z' },
] as const;

export type AppTab = (typeof tabs)[number]['id'];

export function BottomNavigation({ active }: { active: AppTab | null }) {
  return <nav className="app-navigation" aria-label="Navegação principal">
    {tabs.map(tab => <a key={tab.id} href={tab.href} aria-current={active === tab.id ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={tab.icon} /></svg>
      <span>{tab.label}</span>
    </a>)}
  </nav>;
}
