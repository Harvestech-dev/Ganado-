import { useEffect, useRef, useState, type ButtonHTMLAttributes } from 'react';
import type { PlausibilityVerdict } from '../../domain/weight-plausibility';
import { InvalidWeightError } from '../../domain/weighing';
import type { AnimalOverview } from '../../application/animal-overview';
import { ImplausibleWeightError, type RegisteredWeighing, type RegisterWeighingCommand } from '../../application/register-weighing';
import { formatWeight } from '../../../shared/ui/format';
import { AnimalMetrics } from './animal-card';
import { AnimalDeck, type DeckArrival, type LeavingCard } from './animal-deck';
import { DayProgress } from './day-progress';
import { ImplausibleWeightPrompt } from './implausible-weight-prompt';
import { nextPendingIndex } from './pending-weighings';
import { TagSearch } from './tag-search';
import { useSwipe } from './use-swipe';
import { nudge, pressKey, suggest, toKg, type Key, type WeightInput } from './weight-input';
import { WeightKeypad } from './weight-keypad';

interface ChuteViewProps {
  animals: AnimalOverview[];
  onRegister(command: RegisterWeighingCommand): Promise<RegisteredWeighing>;
}

type Notice = { kind: 'success' | 'error'; text: string };

/** Container: owns chute-session state (position in line, keypad input) and delegates saving. */
export function ChuteView({ animals, onRegister }: ChuteViewProps) {
  const [index, setIndex] = useState(0);
  // What the operator typed, tied to the animal it was typed for. Any other animal starts from its suggestion.
  const [entry, setEntry] = useState<{ animalId: string; input: WeightInput } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  // A flagged weight waiting for the operator. It only applies while the same animal and value are on screen.
  const [flagged, setFlagged] = useState<{ animalId: string; text: string; verdict: PlausibilityVerdict } | null>(null);
  // The tag on the card, focused after a jump so the operator (and a screen reader) lands on the animal.
  const tagOnCard = useRef<HTMLParagraphElement>(null);
  // The animal a swipe brought on top of the deck, and which way. Any other way of moving shows it in place.
  const [arrival, setArrival] = useState<{ animalId: string; via: DeckArrival } | null>(null);
  // The card a swipe to the next animal sent flying off the deck, until its animation ends.
  const [leaving, setLeaving] = useState<LeavingCard | null>(null);

  // Bumped on every jump; the focus moves after rendering, once the card for the picked animal is mounted.
  const [jumps, setJumps] = useState(0);

  // Moving by any means but a swipe: the animal shows in place, even one a swipe brought in before.
  const moveTo = (target: number) => {
    setArrival(null);
    setLeaving(null);
    setIndex(target);
  };

  const jumpTo = (picked: AnimalOverview) => {
    moveTo(animals.indexOf(picked));
    setJumps((count) => count + 1);
  };

  useEffect(() => {
    if (jumps) tagOnCard.current?.focus();
  }, [jumps]);

  const swipe = useSwipe({
    canPrevious: index > 0,
    canNext: index < animals.length - 1,
    onSwipe(direction, offsetPx) {
      const target = direction === 'next' ? index + 1 : index - 1;
      setArrival({ animalId: animals[target].id, via: direction });
      setLeaving(direction === 'next' ? { animal: animals[index], offsetPx } : null);
      setIndex(target);
    },
  });

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const animal = animals[index];
  if (!animal) return <p className="text-center text-ink-muted">No hay animales en el lote.</p>;

  const input = entry?.animalId === animal.id ? entry.input : suggest(animal.projectedWeightTodayKg);
  const edit = (next: WeightInput) => setEntry({ animalId: animal.id, input: next });

  const pending = flagged?.animalId === animal.id && flagged.text === input.text ? flagged : null;

  const handleSubmit = async (confirmImplausible = false) => {
    try {
      const saved = await onRegister({ animalId: animal.id, weightKg: toKg(input), confirmImplausible });
      setFlagged(null);
      setNotice({ kind: 'success', text: `Caravana #${saved.tag} registrada: ${formatWeight(saved.weightKg)}` });
      setEntry(null);
      // On to the next animal still to weigh today; with none left, stay on this one.
      setArrival(null);
      setLeaving(null);
      setIndex((prev) => nextPendingIndex(animals, prev) ?? prev);
    } catch (error) {
      if (error instanceof ImplausibleWeightError) {
        setFlagged({ animalId: animal.id, text: input.text, verdict: error.verdict });
        return;
      }
      const text = error instanceof InvalidWeightError ? 'Peso inválido: debe ser mayor a 0 kg' : 'No se pudo guardar la pesada';
      setNotice({ kind: 'error', text });
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div
          role="status"
          className={`rounded-control border px-6 py-3 font-headline font-bold ${
            notice.kind === 'success'
              ? 'border-positive bg-positive-soft text-positive-ink'
              : 'border-error bg-error-soft text-error'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section className="space-y-4 rounded-card border border-outline-soft bg-surface p-4 sm:p-6">
          <DayProgress animals={animals} onPick={jumpTo} />
          <p aria-live="polite" className="font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Animal {index + 1} de {animals.length} en manga
            <span className="sr-only">, caravana #{animal.tag}</span>
          </p>
          {/*
            Phones: the search alone; the card is swiped instead, and Anterior and Siguiente stay for screen readers
            and keyboards, showing up below the search when focused. A narrow window used with a mouse keeps them
            below the search, as the mouse cannot swipe. Wider screens: the search between them.
          */}
          <div className="grid grid-cols-2 items-start gap-2 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <div className="col-span-2 sm:order-2 sm:col-span-1">
              <TagSearch animals={animals} onPick={jumpTo} />
            </div>
            <NavButton className="sm:order-1" disabled={index === 0} onClick={() => moveTo(index - 1)}>
              <span aria-hidden="true">←</span> Anterior
            </NavButton>
            <NavButton className="sm:order-3" disabled={index === animals.length - 1} onClick={() => moveTo(index + 1)}>
              Siguiente <span aria-hidden="true">→</span>
            </NavButton>
          </div>
          <AnimalDeck
            animal={animal}
            tagRef={tagOnCard}
            next={animals[index + 1]}
            waiting={animals.length - 1 - index}
            offsetPx={swipe.offsetPx}
            dragging={swipe.dragging}
            swipeHandlers={swipe.handlers}
            arrival={arrival?.animalId === animal.id ? arrival.via : null}
            leaving={leaving}
            onLeft={() => setLeaving(null)}
          />
          <p aria-hidden="true" className="hidden text-center text-xs font-semibold text-ink-muted max-sm:pointer-coarse:block">
            ← Deslizá la tarjeta para cambiar de animal →
          </p>
          <AnimalMetrics animal={animal} />
        </section>

        <WeightKeypad
          input={input}
          onKey={(key: Key) => edit(pressKey(input, key))}
          onNudge={(deltaKg) => edit(nudge(input, deltaKg))}
          onSubmit={() => handleSubmit()}
          confirmation={
            pending && (
              <ImplausibleWeightPrompt
                weightKg={toKg(input)}
                verdict={pending.verdict}
                onCorrect={() => edit(pressKey(input, 'C'))}
                onConfirm={() => handleSubmit(true)}
              />
            )
          }
        />
      </div>
    </div>
  );
}

/**
 * Steps through the line. Sits level with the search field (below its label) and is as tall, for gloved hands.
 * Hidden on phones, where the card is swiped, until it gets the focus; never with a mouse, which cannot swipe.
 */
function NavButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex min-h-14 items-center justify-center gap-1 whitespace-nowrap rounded-control border border-outline-soft bg-surface-low px-4 font-headline font-semibold text-ink transition-colors hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50 max-sm:pointer-coarse:sr-only max-sm:pointer-coarse:focus:not-sr-only sm:mt-5 ${className}`}
    />
  );
}
