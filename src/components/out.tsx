/** Leaves the portfolio: always a new tab, always marked, so it never reads as internal navigation. */
export function Out({ href, children, className = 'quiet-link', label }: { href: string; children: React.ReactNode; className?: string; label?: string }) {
  return <a className={`${className} out`} href={href} target="_blank" rel="noopener noreferrer">{children}{label && <span className="sr-only"> {label}</span>}<svg className="out-mark" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8"/></svg><span className="sr-only"> (opens in a new tab)</span></a>;
}
