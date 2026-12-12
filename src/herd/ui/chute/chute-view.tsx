import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type RefObject } from 'react';
import type { PlausibilityVerdict } from '../../domain/weight-plausibility';
import { InvalidWeightError } from '../../domain/weighing';
import type { AnimalOverview } from '../../application/animal-overview';
import { ImplausibleWeightError, type RegisteredWeighing, type RegisterWeighingCommand } from '../../application/register-weighing';
import { formatWeight } from '../../../shared/ui/format';
import { AnimalCard } from './animal-card';
import { AnimalDeck, type DeckArrival, type LeavingCard } from './animal-deck';
import { ChuteHeader } from './chute-header';
import { ImplausibleWeightPrompt } from './implausible-weight-prompt';
import { FloatingNotice, type Notice } from './floating-notice';
import { nextPendingIndex, pendingOf } from './pending-weighings';
import { RecentWeighings } from './recent-weighings';
import { TagEditor } from './tag-editor';
import { useSwipe } from './use-swipe';
import { EMPTY, nudge, prefill, suggest, toKg, typeInto, type WeightInput } from './weight-input';
import { WeightEntry } from './weight-entry';

interface ChuteViewProps {
  lotName: string;
  animals: AnimalOverview[];
  headingRef?: RefObject<HTMLHeadingElement | null>;
  onRegister(command: RegisterWeighingCommand): Promise<RegisteredWeighing>;
  onExit(): void;
}

/** Where the focus goes after rendering: the tag after a jump, the weight when a correction opens. */
type FocusTarget = { on: 'tag' | 'weight'; count: number };

/**
 * Container: owns chute-session state (the animal on top, the weight typed, a correction under way) and delegates
 * saving. The line holds only the animals still to weigh today; the ones already weighed are reached to correct them.
 */
export function ChuteView({ lotName, animals, headingRef, onRegister, onExit }: ChuteViewProps) {
  // The pending animal on top, by id, so it stays put when the line reloads after a save.
  const [currentId, setCurrentId] = useState<string | null>(null);
  // An animal weighed today, reopened to correct its weighing; the line waits behind it.
  const [correctingId, setCorrectingId] = useState<string | null>(null);
  // What the operator typed, tied to the animal it was typed for. Any other animal starts from its suggestion.
  const [entry, setEntry] = useState<{ animalId: string; input: WeightInput } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  // Stable, so typing while a notice shows does not restart its countdown.
  const closeNotice = useCallback(() => setNotice(null), []);
  // A flagged weight waiting for the operator. It only applies while the same animal and value are on screen.
  const [flagged, setFlagged] = useState<{ animalId: string; text: string; verdict: PlausibilityVerdict } | null>(null);
  const tagOnCard = useRef<HTMLButtonElement>(null);
  const weightBox = useRef<HTMLInputElement>(null);
  // The animal a swipe brought on top of the deck, and which way. Any other way of moving shows it in place.
  const [arrival, setArrival] = useState<{ animalId: string; via: DeckArrival } | null>(null);
  // The card a swipe to the next animal sent flying off the deck, until its animation ends.
  const [leaving, setLeaving] = useState<LeavingCard | null>(null);
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);

  const line = pendingOf(animals);
  const position = Math.max(
    line.findIndex((animal) => animal.id === currentId),
    0,
  );
  const correcting = animals.find((animal) => animal.id === correctingId);

  const focus = (on: FocusTarget['on']) => setFocusTarget((previous) => ({ on, count: (previous?.count ?? 0) + 1 }));

  useEffect(() => {
    // A jump puts the focus on the tag, unless the operator settled it by tapping another field, which keeps it.
    const lost = !document.activeElement || document.activeElement === document.body;
    if (focusTarget?.on === 'tag' && lost) tagOnCard.current?.focus();
    if (focusTarget?.on === 'weight') weightBox.current?.focus();
  }, [focusTarget]);

  // Moving by any means but a swipe: the animal shows in place, even one a swipe brought in before.
  const moveTo = (target: number) => {
    setArrival(null);
    setLeaving(null);
    setCurrentId(line[target].id);
  };

  const jumpTo = (picked: AnimalOverview) => {
    moveTo(line.indexOf(picked));
    focus('tag');
  };

  // A correction starts from the saved weight, never from what was typed for that animal before.
  const forget = (animalId: string) => setEntry((previous) => (previous?.animalId === animalId ? null : previous));

  const startCorrection = (picked: AnimalOverview) => {
    forget(picked.id);
    setArrival(null);
    setLeaving(null);
    setCorrectingId(picked.id);
    focus('weight');
  };

  const endCorrection = () => {
    if (correctingId) forget(correctingId);
    setCorrectingId(null);
  };

  const swipe = useSwipe({
    canPrevious: !correcting && position > 0,
    canNext: !correcting && position < line.length - 1,
    onSwipe(direction, offsetPx) {
      const target = direction === 'next' ? position + 1 : position - 1;
      setArrival({ animalId: line[target].id, via: direction });
      setLeaving(direction === 'next' ? { animal: line[position], offsetPx } : null);
      setCurrentId(line[target].id);
    },
  });

  const header = <ChuteHeader lotName={lotName} animals={animals} headingRef={headingRef} onExit={onExit} />;

  if (animals.length === 0)
    return (
      <div className="space-y-6">
        {header}
        <p className="text-center text-ink-muted">No hay animales en el lote.</p>
      </div>
    );

  const animal = correcting ?? line[position];

  const handleSubmit = async (target: AnimalOverview, input: WeightInput, confirmImplausible = false) => {
    try {
      const saved = await onRegister({ animalId: target.id, weightKg: toKg(input), confirmImplausible });
      setFlagged(null);
      setEntry(null);
      setArrival(null);
      setLeaving(null);
      if (correcting) {
        setNotice({ kind: 'success', text: `Caravana #${saved.tag} corregida: ${formatWeight(saved.weightKg)}` });
        setCorrectingId(null);
        return;
      }
      setNotice({ kind: 'success', text: `Caravana #${saved.tag} registrada: ${formatWeight(saved.weightKg)}` });
      // On to the next animal still to weigh today; with none left, the line empties once it reloads.
      const next = nextPendingIndex(animals, animals.indexOf(target));
      if (next !== null) setCurrentId(animals[next].id);
    } catch (error) {
      if (error instanceof ImplausibleWeightError) {
        setFlagged({ animalId: target.id, text: input.text, verdict: error.verdict });
        return;
      }
      const text = error instanceof InvalidWeightError ? 'Peso inválido: debe ser mayor a 0 kg' : 'No se pudo guardar la pesada';
      setNotice({ kind: 'error', text });
    }
  };

  return (
    <div className="space-y-6">
      <FloatingNotice notice={notice} onClose={closeNotice} />
      {header}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section className="space-y-4 rounded-card border border-outline-soft bg-surface p-4 sm:p-6">
          {animal && (correcting ? <CorrectionBanner tag={correcting.tag} onCancel={endCorrection} /> : <LineHeader left={line.length} tag={animal.tag} />)}
          {animal && !correcting && line.length > 1 && (
            // Phones swipe the card instead; Anterior and Siguiente stay for screen readers and keyboards, showing up
            // when focused. A narrow window used with a mouse keeps them, as the mouse cannot swipe.
            <div className="flex justify-between gap-2">
              <NavButton disabled={position === 0} onClick={() => moveTo(position - 1)}>
                <span aria-hidden="true">←</span> Anterior
              </NavButton>
              <NavButton disabled={position === line.length - 1} onClick={() => moveTo(position + 1)}>
                Siguiente <span aria-hidden="true">→</span>
              </NavButton>
            </div>
          )}
          {animal &&
            (correcting ? (
              <AnimalCard animal={correcting} className="shadow-lift" />
            ) : (
              <AnimalDeck
                animal={animal}
                tag={<TagEditor animal={animal} animals={animals} tagRef={tagOnCard} onJump={jumpTo} onCorrect={startCorrection} />}
                next={line[position + 1]}
                waiting={line.length - 1 - position}
                offsetPx={swipe.offsetPx}
                dragging={swipe.dragging}
                swipeHandlers={swipe.handlers}
                arrival={arrival?.animalId === animal.id ? arrival.via : null}
                leaving={leaving}
                onLeft={() => setLeaving(null)}
              />
            ))}
          {animal && !correcting && line.length > 1 && (
            <p aria-hidden="true" className="hidden text-center text-xs font-semibold text-ink-muted max-sm:pointer-coarse:block">
              ← Deslizá la tarjeta para cambiar de animal →
            </p>
          )}
        </section>

        <div className="space-y-4">
          {animal && (
            // Not keyed by animal: the weight box keeps the focus after a save, so the next weight is typed right away.
            <WeightPanel
              animal={animal}
              correcting={Boolean(correcting)}
              entry={entry}
              flagged={flagged}
              weightBox={weightBox}
              onEdit={(input) => setEntry({ animalId: animal.id, input })}
              onClear={() => {
                setEntry({ animalId: animal.id, input: EMPTY });
                focus('weight');
              }}
              onSubmit={(input, confirmImplausible) => handleSubmit(animal, input, confirmImplausible)}
            />
          )}
          <RecentWeighings animals={animals} onCorrect={startCorrection} />
        </div>
      </div>
    </div>
  );
}

interface WeightPanelProps {
  animal: AnimalOverview;
  correcting: boolean;
  entry: { animalId: string; input: WeightInput } | null;
  flagged: { animalId: string; text: string; verdict: PlausibilityVerdict } | null;
  weightBox: RefObject<HTMLInputElement | null>;
  onEdit(input: WeightInput): void;
  onClear(): void;
  onSubmit(input: WeightInput, confirmImplausible?: boolean): void;
}

/** The weight box for the animal on top: its suggestion (or its saved weight, when correcting) until typed over. */
function WeightPanel({ animal, correcting, entry, flagged, weightBox, onEdit, onClear, onSubmit }: WeightPanelProps) {
  const start = correcting ? prefill(animal.currentWeightKg) : suggest(animal.projectedWeightTodayKg);
  const input = entry?.animalId === animal.id ? entry.input : start;
  const pending = flagged?.animalId === animal.id && flagged.text === input.text ? flagged : null;

  return (
    <WeightEntry
      input={input}
      origin={correcting ? 'Guardado hoy' : 'Sugerido: esperado hoy'}
      submitLabel={correcting ? 'Guardar corrección' : 'Guardar y pasar al siguiente →'}
      inputRef={weightBox}
      onType={(raw) => onEdit(typeInto(input, raw))}
      onNudge={(deltaKg) => onEdit(nudge(input, deltaKg))}
      onSubmit={() => onSubmit(input)}
      confirmation={
        pending && <ImplausibleWeightPrompt weightKg={toKg(input)} verdict={pending.verdict} onCorrect={onClear} onConfirm={() => onSubmit(input, true)} />
      }
    />
  );
}

/**
 * How many animals are left, said aloud with the tag on top whenever the line moves. Only for screen readers:
 * on screen, the header's count already says it.
 */
function LineHeader({ left, tag }: { left: number; tag: string }) {
  return (
    <p aria-live="polite" className="sr-only">
      {left === 1 ? 'Queda 1' : `Quedan ${left}`}, caravana #{tag}
    </p>
  );
}

/** Says which weighing is being corrected, with the way back to the line. */
function CorrectionBanner({ tag, onCancel }: { tag: string; onCancel(): void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-control border-2 border-warning bg-warning-soft px-4 py-2">
      <p aria-live="polite" className="font-headline font-extrabold text-warning-ink">
        <span aria-hidden="true">✎</span> Corrigiendo #{tag}
      </p>
      <button
        type="button"
        onClick={onCancel}
        className="min-h-12 rounded-control border-2 border-outline bg-surface px-4 font-headline font-bold text-ink hover:bg-surface-low"
      >
        Cancelar
      </button>
    </div>
  );
}

/**
 * Steps through the line, for gloved hands as tall as the other controls.
 * Hidden on phones, where the card is swiped, until it gets the focus; never with a mouse, which cannot swipe.
 */
function NavButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex min-h-14 items-center justify-center gap-1 whitespace-nowrap rounded-control border border-outline-soft bg-surface-low px-4 font-headline font-semibold text-ink transition-colors hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50 max-sm:pointer-coarse:sr-only max-sm:pointer-coarse:focus:not-sr-only ${className}`}
    />
  );
}
