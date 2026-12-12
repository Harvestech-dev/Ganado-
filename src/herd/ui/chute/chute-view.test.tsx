// @vitest-environment jsdom
import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getLotOverview } from '../../application/get-lot-overview';
import { createInMemoryHerdStore } from '../../infrastructure/in-memory-herd-store';
import type { AnimalOverview } from '../../application/animal-overview';
import type { RegisteredWeighing, RegisterWeighingCommand } from '../../application/register-weighing';
import { createPilotSeed, PILOT_LOT_ID } from '../../infrastructure/seed';
import { formatWeight } from '../../../shared/ui/format';
import { formatShortDate } from '../../../shared/ui/date';
import { ChuteView } from './chute-view';
import { suggest } from './weight-input';

/**
 * The 30 calves of the pilot lot, #101 to #130, in that order. Here only #101 to #103 are weighed today
 * (the pilot weighs more), so the line is #104 to #130.
 */
async function pilotAnimals() {
  const clock = () => new Date();
  const store = createInMemoryHerdStore(createPilotSeed(clock()));
  const { animals } = await getLotOverview({ ...store, clock })({ lotId: PILOT_LOT_ID });
  return animals.map((animal) => ({ ...animal, weighedToday: Number(animal.tag) <= 103 }));
}

/** The chute as the app runs it: each save reloads the line, with the animal weighed now. */
function LiveChute({
  initial,
  onRegister,
  onExit = () => {},
}: {
  initial: AnimalOverview[];
  onRegister(command: RegisterWeighingCommand): Promise<RegisteredWeighing>;
  onExit?(): void;
}) {
  const [animals, setAnimals] = useState(initial);
  const [clock] = useState(() => ({ now: Date.now() }));
  const register = async (command: RegisterWeighingCommand) => {
    const saved = await onRegister(command);
    clock.now += 1000;
    const weighedAt = new Date(clock.now);
    setAnimals((line) =>
      line.map((animal) =>
        animal.id === command.animalId ? { ...animal, weighedToday: true, currentWeightKg: command.weightKg, lastWeighedAt: weighedAt } : animal,
      ),
    );
    return saved;
  };
  return <ChuteView lotName="Lote piloto #1" animals={animals} onRegister={register} onExit={onExit} />;
}

/**
 * Renders the chute on the pilot lot. `retag` maps a pilot tag to another one, for tags the pilot does not have;
 * `adjust` changes any other field.
 */
async function renderChute(retag: Record<string, string> = {}, adjust = (animal: AnimalOverview) => animal) {
  const user = userEvent.setup();
  const animals = (await pilotAnimals()).map((animal) => adjust({ ...animal, tag: retag[animal.tag] ?? animal.tag }));
  const onRegister = vi.fn(async ({ animalId, weightKg }: RegisterWeighingCommand) => ({
    tag: animals.find((animal) => animal.id === animalId)!.tag,
    weightKg,
  }));
  render(<LiveChute initial={animals} onRegister={onRegister} />);
  const byTag = (tag: string) => animals.find((animal) => animal.tag === tag)!;
  return { user, animals, onRegister, byTag };
}

/** Only these pilot tags are still to weigh today; every other animal is weighed. */
const onlyPending =
  (...tags: string[]) =>
  (animal: AnimalOverview) => ({ ...animal, weighedToday: !tags.includes(animal.tag) });

const saveButton = () => screen.getByRole('button', { name: /^Guardar y pasar al siguiente/ });
const weightBox = () => screen.getByRole('textbox', { name: 'Peso actual' });

/** The tag on the card on top of the deck, a button that turns into the tag field. */
const tagOnCard = (tag: string) => screen.getByRole('button', { name: `Cambiar caravana, actual ${tag}` });
const tagField = () => screen.getByRole('textbox', { name: 'Ir a caravana' });
const queryTagField = () => screen.queryByRole('textbox', { name: 'Ir a caravana' });

/** The cards peeking behind the one on top, one per animal waiting next in line. */
const waitingCards = () => screen.queryAllByTestId('deck-waiting');

/** The card a swipe to the next animal sends flying off the deck. */
const leavingCard = () => screen.queryByTestId('deck-leaving');

/** Opens the tag field on the card and types `text` in it. */
async function typeTag(user: ReturnType<typeof userEvent.setup>, onCard: string, text: string) {
  await user.click(tagOnCard(onCard));
  await user.type(tagField(), text);
}

describe('ChuteView tag on the card', () => {
  it('starts on the first animal still to weigh, its tag a button that says what it does', async () => {
    await renderChute();

    expect(tagOnCard('104')).toHaveTextContent('#104');
    expect(screen.getByText(/^Quedan 27/)).toHaveTextContent('caravana #104');
  });

  it('turns into a field when tapped, and jumps straight to the tag typed on Enter', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '120{Enter}');

    expect(tagOnCard('120')).toHaveFocus();
    expect(screen.getByText(/^Quedan 27/)).toHaveTextContent('caravana #120');
    expect(queryTagField()).not.toBeInTheDocument();
  });

  it('lists the matching tags while typing, at most six, and says how many there are', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '12');

    const matches = screen.getAllByRole('button', { name: /^#1\d\d/ });
    expect(matches.map((button) => button.textContent?.slice(0, 4))).toEqual(['#120', '#121', '#122', '#123', '#124', '#125']);
    expect(tagField()).toHaveAccessibleDescription('Mostrando 6 de 11 caravanas. Seguí escribiendo para acotar.');
  });

  it('moves to a listed tag when it is tapped, and puts the focus on it', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '#127');
    expect(tagField()).toHaveAccessibleDescription('1 caravana coincide.');
    await user.click(screen.getByRole('button', { name: /^#127/ }));

    expect(tagOnCard('127')).toHaveFocus();
    expect(queryTagField()).not.toBeInTheDocument();
  });

  it('does not jump on Enter while several tags match and none is exact', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '12{Enter}');

    expect(tagField()).toHaveValue('12');
    expect(screen.getAllByRole('button', { name: /^#12/ })).toHaveLength(6);
  });

  it('jumps on Enter to the exact tag among others that contain it, ignoring letter case and a leading #', async () => {
    const { user } = await renderChute({ '105': 'A1', '106': 'A12' });

    await typeTag(user, '104', '#a1{Enter}');

    expect(tagOnCard('A1')).toHaveFocus();
  });

  it('says when no tag matches, and stays on the same animal on Enter', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '999{Enter}');

    expect(tagField()).toHaveAccessibleDescription('Ninguna caravana coincide con 999.');
  });

  it('puts the tag back on Escape, on the same animal, with the focus on it', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '12{Escape}');

    expect(tagOnCard('104')).toHaveFocus();
    expect(screen.queryByRole('button', { name: /^#12/ })).not.toBeInTheDocument();
  });

  it('keeps the focus in the tag field when a match is pressed, so a browser that does not focus buttons (Safari) still lands the tap', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '12');
    const match = screen.getByRole('button', { name: /^#120/ });

    // fireEvent returns false when the press's default (moving the focus out of the field) was prevented.
    expect(fireEvent.mouseDown(match)).toBe(false);
    // With the focus kept, the editor stays open until the click lands, and the click picks the match.
    fireEvent.mouseUp(match);
    fireEvent.click(match);
    expect(tagOnCard('120')).toBeInTheDocument();
  });

  it('puts the tag back when the operator taps outside the field left empty', async () => {
    const { user } = await renderChute();

    await user.click(tagOnCard('104'));
    await user.click(document.body);

    expect(tagOnCard('104')).toBeInTheDocument();
    expect(queryTagField()).not.toBeInTheDocument();
  });

  it('moves to the typed tag when the operator taps outside and it is the exact or the only match, since the iPhone keypad has no Enter', async () => {
    const { user } = await renderChute({ '105': 'A1', '106': 'A12' });

    await typeTag(user, '104', '127');
    await user.click(document.body);
    expect(tagOnCard('127')).toHaveFocus();

    await typeTag(user, '127', 'a1');
    await user.click(document.body);
    expect(tagOnCard('A1')).toBeInTheDocument();
    expect(queryTagField()).not.toBeInTheDocument();
  });

  it('leaves the focus where the operator tapped when tapping outside moves to the typed tag', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '127');
    await user.click(weightBox());

    expect(tagOnCard('127')).toBeInTheDocument();
    expect(weightBox()).toHaveFocus();
  });

  it('puts the tag back without moving when the operator taps a button outside, so Guardar never saves the typed tag unseen', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '127');
    await user.click(saveButton());

    expect(await screen.findByText(/^Caravana #104 registrada/)).toBeInTheDocument();
    expect(screen.queryByText(/^Caravana #127 registrada/)).not.toBeInTheDocument();
  });

  it('puts the tag back without moving when a button is pressed on Safari, which leaves the field with no new focus', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '127');
    fireEvent.pointerDown(saveButton());

    expect(queryTagField()).not.toBeInTheDocument();
    expect(tagOnCard('104')).toBeInTheDocument();
  });

  it('still settles the typed tag after a press on a disabled button, which does nothing', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '127');
    const previous = screen.getByRole('button', { name: /Anterior/ });
    expect(previous).toBeDisabled();
    fireEvent.pointerDown(previous);
    fireEvent.focusOut(tagField(), { relatedTarget: null });

    expect(tagOnCard('127')).toBeInTheDocument();
  });

  it('puts the tag back when the operator moves on to the weight box with several matches left listed', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '12');
    await user.click(document.body);
    expect(tagField()).toHaveValue('12');
    await user.click(weightBox());

    expect(queryTagField()).not.toBeInTheDocument();
    expect(tagOnCard('104')).toBeInTheDocument();
    expect(weightBox()).toHaveFocus();
  });

  it('puts the tag back when the operator taps Guardar with several matches left listed, so the card shows the animal it saves', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '12');
    await user.click(document.body);
    expect(tagField()).toHaveValue('12');

    // Already on the press, before the click saves: the operator sees #104 when it is saved.
    fireEvent.pointerDown(saveButton());
    expect(queryTagField()).not.toBeInTheDocument();
    expect(tagOnCard('104')).toBeInTheDocument();
  });

  it('puts the tag back when the operator goes straight to the weight box from a tag nothing matches', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '999');
    await user.click(weightBox());

    expect(queryTagField()).not.toBeInTheDocument();
    expect(tagOnCard('104')).toBeInTheDocument();
  });

  it('lands a tap on a listed match even when the browser leaves the field first, with an exact match also listed', async () => {
    const { user } = await renderChute({ '105': '12' });

    await typeTag(user, '104', '12');
    const match = screen.getByRole('button', { name: /^#120/ });
    fireEvent.pointerDown(match);
    fireEvent.focusOut(tagField(), { relatedTarget: null });
    expect(tagField()).toHaveValue('12');
    fireEvent.click(match);

    expect(tagOnCard('120')).toBeInTheDocument();
  });

  it('opens the correction when the operator taps outside on a tag already weighed today', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '102');
    await user.click(document.body);

    expect(screen.getByText(/Corrigiendo #102/)).toBeInTheDocument();
  });

  it('keeps the matches listed when the operator taps outside while several match and none is exact', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '12');
    await user.click(document.body);

    expect(tagField()).toHaveValue('12');
    expect(tagField()).toBeValid();
    expect(screen.getAllByRole('button', { name: /^#12/ })).toHaveLength(6);
    await user.click(screen.getByRole('button', { name: /^#125/ }));
    expect(tagOnCard('125')).toBeInTheDocument();
  });

  it('marks the field as an error when the operator taps outside and no tag matches, until the text changes', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '999');
    expect(tagField()).toBeValid();
    await user.click(document.body);

    expect(tagField()).toBeInvalid();
    expect(tagField()).toHaveAccessibleDescription('Ninguna caravana coincide con 999.');
    expect(screen.queryByRole('button', { name: /^Cambiar caravana/ })).not.toBeInTheDocument();

    await user.type(tagField(), '{Backspace}');
    expect(tagField()).toBeValid();
  });

  it('offers to correct a tag already weighed today instead of jumping to it', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '102');
    const choice = screen.getByRole('button', { name: /^#102/ });
    expect(choice).toHaveTextContent('Ya pesado hoy · ✎ Corregir');
    await user.click(choice);

    expect(screen.getByText(/Corrigiendo #102/)).toBeInTheDocument();
  });

  it('shows only the last weighing and its date on the card, not the expected weight nor the gain', async () => {
    const { byTag } = await renderChute();
    const animal = byTag('104');

    expect(screen.getByText(/^Último pesaje:/, { ignore: '[inert] *' })).toHaveTextContent(
      `Último pesaje: ${formatWeight(animal.currentWeightKg)} · ${formatShortDate(animal.lastWeighedAt)}`,
    );
    const card = tagOnCard('104').closest('.border-l-primary')!;
    expect(card).not.toHaveTextContent(/Esperado|GDP/);
  });
});

/** Drags a finger `dx` pixels across `target`, left when negative, and lifts it. */
function swipe(target: Element, dx: number) {
  const start = { pointerId: 1, pointerType: 'touch', clientX: 200, clientY: 300 };
  fireEvent.pointerDown(target, start);
  fireEvent.pointerMove(target, { ...start, clientX: 200 + dx });
  fireEvent.pointerUp(target, { ...start, clientX: 200 + dx });
}

/**
 * Ends the CSS animation on `element`. Without AnimationEvent, as in jsdom, React listens for the prefixed
 * webkitAnimationEnd instead of animationend, so both are sent.
 */
function endAnimation(element: Element) {
  fireEvent.animationEnd(element);
  fireEvent(element, new Event('webkitAnimationEnd', { bubbles: true }));
}

describe('ChuteView swipe through the pending animals', () => {
  it('skips the animals already weighed today, both ways', async () => {
    await renderChute({}, onlyPending('104', '107', '110'));

    swipe(tagOnCard('104'), -120);
    expect(tagOnCard('107')).toBeInTheDocument();
    expect(screen.getByText(/^Quedan 3/)).toHaveTextContent('caravana #107');

    swipe(tagOnCard('107'), 120);
    expect(tagOnCard('104')).toBeInTheDocument();
  });

  it('steps through the pending animals with Anterior and Siguiente too', async () => {
    const { user } = await renderChute({}, onlyPending('104', '107'));

    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(tagOnCard('107')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('stays on the animal after a short drag', async () => {
    await renderChute();

    swipe(tagOnCard('104'), -10);

    expect(tagOnCard('104')).toBeInTheDocument();
  });

  it('does not open the tag field when a drag ends on the tag', async () => {
    await renderChute();

    // Too short to change animal, long enough not to be a tap.
    swipe(tagOnCard('104'), -20);
    // The click a finger's drag may end with: a pointer click counts its taps.
    fireEvent.click(tagOnCard('104'), { detail: 1 });

    expect(queryTagField()).not.toBeInTheDocument();
  });

  it('stays on the first pending animal when swiped right, and on the last when swiped left', async () => {
    await renderChute({}, onlyPending('104', '107'));

    swipe(tagOnCard('104'), 120);
    expect(tagOnCard('104')).toBeInTheDocument();

    swipe(tagOnCard('104'), -120);
    swipe(tagOnCard('107'), -120);
    expect(tagOnCard('107')).toBeInTheDocument();
  });

  it('slides in only the animal a swipe brought, not the same one reached later with the buttons', async () => {
    const { user } = await renderChute();
    const slidingIn = (tag: string) => tagOnCard(tag).closest('[class*="animate-deck-"]');

    swipe(tagOnCard('104'), -120);
    expect(slidingIn('105')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Anterior' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(slidingIn('105')).toBeNull();
  });

  it('shows in place an animal a swipe brought, when the tag field jumps back to it', async () => {
    const { user } = await renderChute();
    const slidingIn = (tag: string) => tagOnCard(tag).closest('[class*="animate-deck-"]');

    swipe(tagOnCard('104'), -120);
    await typeTag(user, '105', '120{Enter}');
    await typeTag(user, '120', '105{Enter}');

    expect(slidingIn('105')).toBeNull();
  });

  it('stacks up to two pending animals waiting behind the card, fewer at the end of the line', async () => {
    const { user } = await renderChute();
    expect(waitingCards()).toHaveLength(2);

    await typeTag(user, '104', '129{Enter}');
    expect(waitingCards()).toHaveLength(1);

    await typeTag(user, '129', '130{Enter}');
    expect(waitingCards()).toHaveLength(0);
  });

  it('shows the next pending animal on the first card waiting, out of reach of the focus and screen readers', async () => {
    await renderChute({}, onlyPending('104', '108', '109'));

    const [first, second] = waitingCards();
    expect(within(first).getByText('#108')).toBeInTheDocument();
    expect(first).toHaveAttribute('inert');
    expect(first).toHaveAttribute('aria-hidden', 'true');
    expect(second).toBeEmptyDOMElement();
  });

  it('flies the card that was on top off the deck after a swipe to the next animal, then drops it', async () => {
    await renderChute();

    swipe(tagOnCard('104'), -120);

    const leaving = leavingCard()!;
    expect(within(leaving).getByText('#104')).toBeInTheDocument();
    expect(leaving).toHaveAttribute('inert');
    expect(leaving).toHaveAttribute('aria-hidden', 'true');
    endAnimation(leaving);
    expect(leavingCard()).not.toBeInTheDocument();
  });

  it('keeps the card flying off while an animation inside it ends, and drops it when its own ends', async () => {
    await renderChute();

    swipe(tagOnCard('104'), -120);
    endAnimation(within(leavingCard()!).getByText('#104'));
    expect(leavingCard()).toBeInTheDocument();

    endAnimation(leavingCard()!);
    expect(leavingCard()).not.toBeInTheDocument();
  });

  it('puts the animal a swipe brought on a fresh card, not on the one still holding the drag', async () => {
    await renderChute();
    // A fresh card starts upright where it belongs; the dragged one would glide back from where the finger left it.
    const dragged = tagOnCard('104').closest('.touch-pan-y');

    swipe(tagOnCard('104'), -120);

    expect(tagOnCard('105').closest('.touch-pan-y')).not.toBe(dragged);
  });

  it('drops the card flying off as soon as the operator moves another way', async () => {
    const { user } = await renderChute();

    swipe(tagOnCard('104'), -120);
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(leavingCard()).not.toBeInTheDocument();
  });

  it('brings the previous animal back on top of the deck, with no card flying off', async () => {
    await renderChute();

    swipe(tagOnCard('104'), -120);
    endAnimation(leavingCard()!);
    swipe(tagOnCard('105'), 120);

    expect(tagOnCard('104').closest('[class*="animate-deck-return"]')).not.toBeNull();
    expect(leavingCard()).not.toBeInTheDocument();
  });

  it('keeps the weight typed for an animal after swiping away and back', async () => {
    const { user } = await renderChute();
    await user.type(weightBox(), '3');

    swipe(tagOnCard('104'), -120);
    swipe(tagOnCard('105'), 120);

    expect(weightBox()).toHaveValue('3');
  });
});

describe('ChuteView weight box', () => {
  it('starts from the expected weight, said to be a suggestion', async () => {
    const { byTag } = await renderChute();

    expect(weightBox()).toHaveValue(suggest(byTag('104').projectedWeightTodayKg).text);
    expect(weightBox()).toHaveAccessibleDescription('Sugerido: esperado hoy');
  });

  it('reads three digits as whole kilos and a fourth as the decimal, replacing the suggestion', async () => {
    const { user, onRegister, byTag } = await renderChute();

    await user.type(weightBox(), '385');
    expect(weightBox()).toHaveValue('385');

    await user.type(weightBox(), '3');
    expect(weightBox()).toHaveValue('385,3');

    await user.type(weightBox(), '{Backspace}{Enter}');
    expect(onRegister).toHaveBeenCalledWith({ animalId: byTag('104').id, weightKg: 385, confirmImplausible: false });
  });

  it('does not save a weight of zero, from the button or the keyboard', async () => {
    const { user, onRegister } = await renderChute();

    await user.type(weightBox(), '000{Enter}');

    expect(saveButton()).toBeDisabled();
    expect(onRegister).not.toHaveBeenCalled();
  });

  it('saves with the keyboard Ir key, as with the button', async () => {
    const { user, onRegister, byTag } = await renderChute();

    await user.type(weightBox(), '3850{Enter}');

    expect(onRegister).toHaveBeenCalledWith({ animalId: byTag('104').id, weightKg: 385, confirmImplausible: false });
    expect(await screen.findByText('Caravana #104 registrada: 385 kg')).toBeInTheDocument();
  });

  it('adds and subtracts half a kilo', async () => {
    const { user } = await renderChute();
    await user.type(weightBox(), '3850');

    await user.click(screen.getByRole('button', { name: 'Sumar medio kilo' }));
    expect(weightBox()).toHaveValue('385,5');
    await user.click(screen.getByRole('button', { name: 'Restar medio kilo' }));
    await user.click(screen.getByRole('button', { name: 'Restar medio kilo' }));
    expect(weightBox()).toHaveValue('384,5');
  });

  it('has no keypad of its own and no Limpiar, the phone keyboard does it', async () => {
    await renderChute();

    expect(screen.queryByRole('button', { name: 'Limpiar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '1' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Borrar' })).not.toBeInTheDocument();
    expect(weightBox()).toHaveAttribute('inputmode', 'numeric');
    expect(weightBox()).toHaveAttribute('enterkeyhint', 'go');
  });
});

describe('ChuteView header', () => {
  it('shows only the lot, how many were weighed out of all, and the way out', async () => {
    await renderChute();

    expect(screen.getByRole('heading', { level: 1, name: 'Modo manga · Lote piloto #1' })).toBeInTheDocument();
    expect(screen.getByText('3 / 30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salir de manga' })).toBeInTheDocument();
  });

  it('leaves the chute with a single press of Salir de manga', async () => {
    const user = userEvent.setup();
    const onExit = vi.fn();
    render(<LiveChute initial={await pilotAnimals()} onRegister={vi.fn()} onExit={onExit} />);

    await user.click(screen.getByRole('button', { name: 'Salir de manga' }));

    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('still offers the way out when the lot has no animals', async () => {
    render(<LiveChute initial={[]} onRegister={vi.fn()} />);

    expect(screen.getByText('No hay animales en el lote.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salir de manga' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});

describe('ChuteView weighings of the day', () => {
  it('shows how many animals were weighed today, with no pending list to open', async () => {
    const { animals } = await renderChute();
    const weighed = animals.filter((animal) => animal.weighedToday).length;

    const progress = screen.getByRole('progressbar', { name: 'Pesados hoy' });
    expect(progress).toHaveAttribute('aria-valuenow', String(weighed));
    expect(progress).toHaveAttribute('aria-valuemax', String(animals.length));
    expect(screen.getByText(`Pesados hoy: ${weighed} de ${animals.length}`)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Ver pendientes/ })).not.toBeInTheDocument();
  });

  it('moves to the next pending animal after saving, and the saved one leaves the line', async () => {
    const { user } = await renderChute();

    await user.click(saveButton());

    expect(await screen.findByText(/^Caravana #104 registrada/)).toBeInTheDocument();
    expect(tagOnCard('105')).toBeInTheDocument();
    expect(screen.getByText(/^Quedan 26/)).toBeInTheDocument();
  });

  it('goes back to the first pending animal after saving the last one in line', async () => {
    const { user } = await renderChute();

    await typeTag(user, '104', '130{Enter}');
    await user.click(saveButton());

    expect(await screen.findByText(/^Caravana #130 registrada/)).toBeInTheDocument();
    expect(tagOnCard('104')).toBeInTheDocument();
  });

  it('lists the last three weighings of the day, the latest first', async () => {
    const { user } = await renderChute();

    await user.type(weightBox(), '3001{Enter}');
    await screen.findByText(/^Caravana #104 registrada/);
    await user.type(weightBox(), '3102{Enter}');
    await screen.findByText(/^Caravana #105 registrada/);

    const recent = screen.getByRole('region', { name: 'Últimos pesajes' });
    expect(within(recent).getAllByRole('listitem').map((row) => row.textContent?.split('✎')[0].trim())).toEqual([
      `#105 · ${formatWeight(310.2)}`,
      `#104 · ${formatWeight(300.1)}`,
      expect.stringMatching(/^#10[1-3] · /),
    ]);
  });

  it('corrects a recent weighing and goes back to the pending animal', async () => {
    const { user, onRegister, byTag } = await renderChute();
    await user.type(weightBox(), '3001{Enter}');
    await screen.findByText(/^Caravana #104 registrada/);

    await user.click(screen.getByRole('button', { name: 'Editar #104' }));
    expect(screen.getByText(/Corrigiendo #104/)).toBeInTheDocument();
    expect(weightBox()).toHaveValue('300,1');
    expect(weightBox()).toHaveAccessibleDescription('Guardado hoy');
    expect(weightBox()).toHaveFocus();

    await user.type(weightBox(), '3010');
    await user.click(screen.getByRole('button', { name: 'Guardar corrección' }));

    expect(onRegister).toHaveBeenLastCalledWith({ animalId: byTag('104').id, weightKg: 301, confirmImplausible: false });
    expect(await screen.findByText('Caravana #104 corregida: 301 kg')).toBeInTheDocument();
    expect(screen.queryByText(/Corrigiendo/)).not.toBeInTheDocument();
    expect(tagOnCard('105')).toBeInTheDocument();
  });

  it('cancels a correction without saving, back on the pending animal', async () => {
    const { user, onRegister } = await renderChute();

    await user.click(screen.getByRole('button', { name: 'Editar #103' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onRegister).not.toHaveBeenCalled();
    expect(tagOnCard('104')).toBeInTheDocument();
  });

  it('says when every animal is weighed today, with no card to weigh, and keeps the recent weighings', async () => {
    await renderChute({}, (animal) => ({ ...animal, weighedToday: true }));

    expect(screen.getByText('✓ Todos los animales pesados hoy')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Cambiar caravana/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Peso actual' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Últimos pesajes' })).toBeInTheDocument();
  });

  it('shows the outcome of a save floating over the screen, closed by tapping it', async () => {
    const { user } = await renderChute();

    await user.click(saveButton());
    const notice = await screen.findByRole('button', { name: /^Caravana #104 registrada/ });
    expect(notice.closest('[role="status"]')).toHaveClass('fixed');

    await user.click(notice);
    expect(screen.queryByText(/^Caravana #104 registrada/)).not.toBeInTheDocument();
  });
});
