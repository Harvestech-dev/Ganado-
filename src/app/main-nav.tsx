import { useId, useRef, useState, type KeyboardEvent } from 'react';

export interface NavItem<Id extends string> {
  id: Id;
  label: string;
  badge?: string;
}

interface MainNavProps<Id extends string> {
  items: Array<NavItem<Id>>;
  active: Id;
  onSelect(id: NoInfer<Id>): void;
}

/**
 * The operating modes: a row of tabs on wide screens, and a menu behind a button on phones,
 * where five large tabs do not fit. The button names the open mode, so nobody has to open it to know where they are.
 */
export function MainNav<Id extends string>({ items, active, onSelect }: MainNavProps<Id>) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const currentId = useId();
  const current = items.find((item) => item.id === active);

  const select = (id: Id) => {
    onSelect(id);
    setOpen(false);
  };

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !open) return;
    setOpen(false);
    toggle.current?.focus();
  };

  return (
    <nav aria-label="Modos de operación" onKeyDown={closeOnEscape} className="border-b border-outline-soft bg-surface px-4 sm:px-6">
      <div className="flex items-center justify-between gap-3 py-2 md:hidden">
        <div className="flex shrink-0 items-center gap-2">
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            aria-describedby={currentId}
            onClick={() => setOpen((wasOpen) => !wasOpen)}
            className="inline-flex min-h-14 items-center gap-2 rounded-control border-2 border-outline-soft bg-surface px-3 font-headline text-lg font-bold text-ink"
          >
            <MenuIcon open={open} />
            Menú
          </button>
          {/* A badge stays in sight with the menu closed, and takes you to its mode in one tap. */}
          {items
            .filter((item) => item.badge && item.id !== active)
            .map(({ id, label, badge }) => (
              <button
                key={id}
                type="button"
                aria-label={`${label}: ${badge}`}
                onClick={() => select(id)}
                className="inline-flex min-h-14 w-min items-center justify-center rounded-control border-2 border-primary bg-primary-soft px-3 text-center font-headline text-sm font-extrabold leading-tight tabular-nums text-primary-ink"
              >
                {badge}
              </button>
            ))}
        </div>
        <span id={currentId} className="min-w-0 text-right font-headline text-base font-extrabold leading-tight text-primary-ink">
          {current?.label}
        </span>
      </div>

      <div
        id={listId}
        role="tablist"
        className={`${open ? 'flex' : 'hidden'} mx-auto max-w-7xl flex-col gap-2 pb-3 md:flex md:flex-row md:overflow-x-auto md:py-2`}
      >
        {items.map(({ id, label, badge }) => {
          const selected = id === active;
          return (
            <button
              key={id}
              role="tab"
              aria-selected={selected}
              onClick={() => select(id)}
              className={`inline-flex min-h-14 w-full items-center justify-between gap-2 whitespace-nowrap rounded-control border px-6 font-headline text-lg font-bold transition-colors md:min-h-12 md:w-auto md:justify-start md:text-base ${
                selected
                  ? 'border-primary bg-primary text-white shadow-lift'
                  : 'border-outline-soft bg-surface text-ink-muted hover:bg-surface-low hover:text-ink'
              }`}
            >
              {label}
              {badge && (
                <span
                  className={`rounded-md px-2 py-0.5 text-xs tabular-nums ${selected ? 'bg-surface text-ink' : 'bg-primary-soft text-primary-ink'}`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/** Three bars when closed, a cross when open; the button's text already says what it does. */
function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
      {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}
