import type { PlausibilityVerdict } from '../../domain/weight-plausibility';
import { formatWeight } from '../../../shared/ui/format';
import { roundToHalfKg } from './weight-input';

interface ImplausibleWeightPromptProps {
  weightKg: number;
  verdict: PlausibilityVerdict;
  onCorrect(): void;
  onConfirm(): void;
}

/** Asks the operator to check the scale before storing a weight far from the expected one. */
export function ImplausibleWeightPrompt({ weightKg, verdict, onCorrect, onConfirm }: ImplausibleWeightPromptProps) {
  const percent = Math.round(Math.abs(verdict.deviation) * 100);
  const direction = verdict.deviation > 0 ? 'más' : 'menos';

  return (
    <div role="alert" className="space-y-3 rounded-control border-2 border-error bg-error-soft p-4">
      <p className="font-headline text-lg font-extrabold text-error">Revisá la balanza</p>
      <p className="text-ink">
        <strong>{formatWeight(weightKg)}</strong> es {percent}% {direction} que el esperado para hoy (
        {formatWeight(roundToHalfKg(verdict.expectedWeightKg))}). ¿Es correcto?
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onCorrect}
          className="min-h-16 rounded-control bg-ink px-2 font-headline text-base font-extrabold whitespace-nowrap text-surface sm:text-lg transition-transform active:translate-y-0.5"
        >
          Corregir
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-16 rounded-control border-2 border-error bg-surface px-2 font-headline text-base font-extrabold whitespace-nowrap text-error sm:text-lg transition-transform hover:bg-error-soft active:translate-y-0.5"
        >
          Guardar igual
        </button>
      </div>
    </div>
  );
}
