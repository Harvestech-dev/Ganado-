import type { ReactNode } from 'react';

interface PanelProps {
  title?: string;
  lede?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function Panel({ title, lede, actions, children }: PanelProps) {
  return (
    <section className="space-y-4 rounded-card border border-outline-soft bg-surface p-6">
      {(title || actions) && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            {title && <h2 className="font-headline text-xl font-extrabold tracking-tight">{title}</h2>}
            {lede && <p className="mt-1 max-w-prose text-ink-muted">{lede}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
