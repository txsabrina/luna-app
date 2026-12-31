export function BackLink({ href, label }: { href: string; label: string }) {
  return <a className="app-back" href={href} aria-label={label} title={label}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="m14 6-6 6 6 6" />
    </svg>
  </a>;
}
