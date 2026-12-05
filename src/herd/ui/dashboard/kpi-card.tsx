export type KpiTone = 'neutral' | 'ok' | 'warning' | 'alert';

const TONE_STYLES: Record<KpiTone, { bar: string; caption: string }> = {
  neutral: { bar: 'border-l-primary', caption: 'text-ink-muted' },
  ok: { bar: 'border-l-positive', caption: 'text-positive' },
  warning: { bar: 'border-l-[#c47f00]', caption: 'text-warning-ink' },
  alert: { bar: 'border-l-error', caption: 'text-error' },
};

interface KpiCardProps {
  label: string;
  value: string;
  caption: string;
  tone?: KpiTone;
}

export function KpiCard({ label, value, caption, tone = 'neutral' }: KpiCardProps) {
  const styles = TONE_STYLES[tone];
  return (
    <div className={`rounded-card border border-l-4 border-outline-soft bg-surface px-6 py-4 ${styles.bar}`}>
      <p className="mb-1 font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">{label}</p>
      <p className="font-headline text-3xl font-extrabold leading-tight tabular-nums">{value}</p>
      <p className={`mt-1 font-bold ${styles.caption}`}>{caption}</p>
    </div>
  );
}
