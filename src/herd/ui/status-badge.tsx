import { STATUS_META, type PerformanceStatus } from './theme';

export function StatusBadge({ status }: { status: PerformanceStatus }) {
  const { label, color, ink, background } = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 font-headline text-xs font-semibold"
      style={{ color: ink, background }}
    >
      <span aria-hidden className="size-2 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  );
}
