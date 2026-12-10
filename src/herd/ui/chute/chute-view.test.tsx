// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getLotOverview } from '../../application/get-lot-overview';
import { createInMemoryHerdStore } from '../../infrastructure/in-memory-herd-store';
import type { AnimalOverview } from '../../application/animal-overview';
import type { RegisterWeighingCommand } from '../../application/register-weighing';
import { createPilotSeed, PILOT_LOT_ID } from '../../infrastructure/seed';
import { formatWeight } from '../../../shared/ui/format';
import { ChuteView } from './chute-view';

/** The 30 calves of the pilot lot, #101 to #130, in that order. */
async function pilotAnimals() {
  const clock = () => new Date();
  const store = createInMemoryHerdStore(createPilotSeed(clock()));
  return (await getLotOverview({ ...store, clock })({ lotId: PILOT_LOT_ID })).animals;
}

/**
 * Renders the chute on the pilot lot. `retag` maps a pilot tag to another one, for tags the pilot does not have;
 * `adjust` changes any other field. Saving succeeds without reloading the line, as when the reload fails.
 */
async function renderChute(retag: Record<string, string> = {}, adjust = (animal: AnimalOverview) => animal) {
  const user = userEvent.setup();
  const animals = (await pilotAnimals()).map((animal) => adjust({ ...animal, tag: retag[animal.tag] ?? animal.tag }));
  const onRegister = vi.fn(async ({ animalId, weightKg }: RegisterWeighingCommand) => ({
    tag: animals.find((animal) => animal.id === animalId)!.tag,
    weightKg,
  }));
  render(<ChuteView animals={animals} onRegister={onRegister} />);
  return { user, animals, search: screen.getByRole('textbox', { name: 'Ir a caravana' }) };
}

const saveButton = () => screen.getByRole('button', { name: /^Guardar y pasar al siguiente/ });

/**
 * Text queries for the card on top of the deck. The cards waiting behind and the one flying off repeat a card's
 * text as inert decoration, so any query for what a card says goes through this option.
 */
const ON_TOP = { ignore: '[inert] *, script, style' };

/** The tag on the card on top of the deck. */
const tagOnCard = (tag: string) => screen.getByText(`#${tag}`, { selector: 'p', ...ON_TOP });

/** The cards peeking behind the one on top, one per animal waiting next in line. */
const waitingCards = () => screen.queryAllByTestId('deck-waiting');

/** The card a swipe to the next animal sends flying off the deck. */
const leavingCard = () => screen.queryByTestId('deck-leaving');

describe('ChuteView tag search', () => {
  it('jumps straight to the tag typed when Enter is pressed, and empties the field', async () => {
    const { user, search } = await renderChute();

    await user.type(search, '120{Enter}');

    expect(tagOnCard('120')).toBeInTheDocument();
    expect(screen.getByText(/Animal 20 de 30 en manga/)).toHaveTextContent('caravana #120');
    expect(search).toHaveValue('');
  });

  it('lists the matching tags while typing, at most six, and says how many there are', async () => {
    const { user, search } = await renderChute();

    await user.type(search, '12');

    const matches = screen.getAllByRole('button', { name: /^#1\d\d/ });
    expect(matches.map((button) => button.textContent?.slice(0, 4))).toEqual(['#120', '#121', '#122', '#123', '#124', '#125']);
    expect(search).toHaveAccessibleDescription('Mostrando 6 de 11 caravanas. Seguí escribiendo para acotar.');
  });

  it('moves to a listed tag when it is tapped, and puts the focus on it', async () => {
    const { user, search } = await renderChute();

    await user.type(search, '#127');
    expect(search).toHaveAccessibleDescription('1 caravana coincide.');
    await user.click(screen.getByRole('button', { name: /^#127/ }));

    expect(tagOnCard('127')).toHaveFocus();
    expect(screen.queryByRole('button', { name: /^#127/ })).not.toBeInTheDocument();
    expect(search).toHaveValue('');
  });

  it('does not jump on Enter while several tags match and none is exact', async () => {
    const { user, search } = await renderChute();

    await user.type(search, '12{Enter}');

    expect(tagOnCard('101')).toBeInTheDocument();
    expect(search).toHaveValue('12');
    expect(screen.getAllByRole('button', { name: /^#12/ })).toHaveLength(6);
  });

  it('jumps on Enter to the exact tag among others that contain it, ignoring letter case and a leading #', async () => {
    const { user, search } = await renderChute({ '105': 'A1', '106': 'A12' });

    await user.type(search, '#a1{Enter}');

    expect(tagOnCard('A1')).toHaveFocus();
    expect(screen.getByText(/Animal 5 de 30 en manga/)).toHaveTextContent('caravana #A1');
  });

  it('says when no tag matches, and stays on the same animal on Enter', async () => {
    const { user, search } = await renderChute();

    await user.type(search, '999{Enter}');

    expect(search).toHaveAccessibleDescription('Ninguna caravana coincide con 999.');
    expect(tagOnCard('101')).toBeInTheDocument();
  });

  it('clears the search with Escape', async () => {
    const { user, search } = await renderChute();

    await user.type(search, '12{Escape}');

    expect(search).toHaveValue('');
    expect(screen.queryByRole('button', { name: /^#12/ })).not.toBeInTheDocument();
  });

  it('still steps through the line with Anterior and Siguiente', async () => {
    const { user } = await renderChute();

    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(tagOnCard('102')).toBeInTheDocument();
    expect(screen.getByText(/Animal 2 de 30 en manga/)).toHaveTextContent('caravana #102');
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

describe('ChuteView swipe on the card', () => {
  it('moves to the next animal when the card is swiped left, and back when swiped right', async () => {
    await renderChute();

    swipe(tagOnCard('101'), -120);
    expect(tagOnCard('102')).toBeInTheDocument();
    expect(screen.getByText(/Animal 2 de 30 en manga/)).toHaveTextContent('caravana #102');

    swipe(tagOnCard('102'), 120);
    expect(tagOnCard('101')).toBeInTheDocument();
  });

  it('stays on the animal after a short drag', async () => {
    await renderChute();

    swipe(tagOnCard('101'), -10);

    expect(tagOnCard('101')).toBeInTheDocument();
  });

  it('stays on the first animal when swiped right, and on the last when swiped left', async () => {
    const { user, search } = await renderChute();

    swipe(tagOnCard('101'), 120);
    expect(tagOnCard('101')).toBeInTheDocument();

    await user.type(search, '130{Enter}');
    swipe(tagOnCard('130'), -120);
    expect(tagOnCard('130')).toBeInTheDocument();
  });

  it('slides in only the animal a swipe brought, not the same one reached later with the buttons', async () => {
    const { user } = await renderChute();
    const slidingIn = (tag: string) => tagOnCard(tag).closest('[class*="animate-deck-"]');

    swipe(tagOnCard('101'), -120);
    expect(slidingIn('102')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Anterior' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(slidingIn('102')).toBeNull();
  });

  it('shows in place an animal a swipe brought, when the tag search jumps back to it', async () => {
    const { user, search } = await renderChute();
    const slidingIn = (tag: string) => tagOnCard(tag).closest('[class*="animate-deck-"]');

    swipe(tagOnCard('101'), -120);
    await user.type(search, '120{Enter}');
    await user.type(search, '102{Enter}');

    expect(slidingIn('102')).toBeNull();
  });

  it('shows in place an animal a swipe brought, when saving moves back to it', async () => {
    // Only #104 and #105 are pending; saving does not reload the line, so #104 stays pending after it is saved.
    const { user } = await renderChute({}, (animal) => ({ ...animal, weighedToday: !['104', '105'].includes(animal.tag) }));
    const slidingIn = (tag: string) => tagOnCard(tag).closest('[class*="animate-deck-"]');

    swipe(tagOnCard('101'), -120);
    swipe(tagOnCard('102'), -120);
    swipe(tagOnCard('103'), -120);
    await user.click(saveButton());
    expect(await screen.findByText(/^Caravana #104 registrada/)).toBeInTheDocument();
    await user.click(saveButton());
    expect(await screen.findByText(/^Caravana #105 registrada/)).toBeInTheDocument();

    expect(slidingIn('104')).toBeNull();
  });

  it('stacks up to two animals waiting behind the card, fewer at the end of the line', async () => {
    const { user, search } = await renderChute();
    expect(waitingCards()).toHaveLength(2);

    await user.type(search, '129{Enter}');
    expect(waitingCards()).toHaveLength(1);

    await user.type(search, '130{Enter}');
    expect(waitingCards()).toHaveLength(0);
  });

  it('shows the next animal on the first card waiting, so a drag reveals it, out of reach of the focus and screen readers', async () => {
    await renderChute();

    const [first, second] = waitingCards();
    expect(within(first).getByText('#102')).toBeInTheDocument();
    expect(first).toHaveAttribute('inert');
    expect(first).toHaveAttribute('aria-hidden', 'true');
    expect(second).toBeEmptyDOMElement();
  });

  it('flies the card that was on top off the deck after a swipe to the next animal, then drops it', async () => {
    await renderChute();

    swipe(tagOnCard('101'), -120);

    const leaving = leavingCard()!;
    expect(within(leaving).getByText('#101')).toBeInTheDocument();
    expect(leaving).toHaveAttribute('inert');
    expect(leaving).toHaveAttribute('aria-hidden', 'true');
    endAnimation(leaving);
    expect(leavingCard()).not.toBeInTheDocument();
  });

  it('keeps the card flying off while an animation inside it ends, and drops it when its own ends', async () => {
    await renderChute();

    swipe(tagOnCard('101'), -120);
    endAnimation(within(leavingCard()!).getByText('#101'));
    expect(leavingCard()).toBeInTheDocument();

    endAnimation(leavingCard()!);
    expect(leavingCard()).not.toBeInTheDocument();
  });

  it('puts the animal a swipe brought on a fresh card, not on the one still holding the drag', async () => {
    await renderChute();
    // A fresh card starts upright where it belongs; the dragged one would glide back from where the finger left it.
    const dragged = tagOnCard('101').closest('.touch-pan-y');

    swipe(tagOnCard('101'), -120);

    expect(tagOnCard('102').closest('.touch-pan-y')).not.toBe(dragged);
  });

  it('drops the card flying off as soon as the operator moves another way', async () => {
    const { user } = await renderChute();

    swipe(tagOnCard('101'), -120);
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(leavingCard()).not.toBeInTheDocument();
  });

  it('brings the previous animal back on top of the deck, with no card flying off', async () => {
    await renderChute();

    swipe(tagOnCard('101'), -120);
    endAnimation(leavingCard()!);
    swipe(tagOnCard('102'), 120);

    expect(tagOnCard('101').closest('[class*="animate-deck-return"]')).not.toBeNull();
    expect(leavingCard()).not.toBeInTheDocument();
  });

  it('keeps the weight typed for an animal after swiping away and back', async () => {
    const { user } = await renderChute();
    await user.click(screen.getByRole('button', { name: 'Limpiar' }));
    await user.click(screen.getByRole('button', { name: '3' }));

    swipe(tagOnCard('101'), -120);
    swipe(tagOnCard('102'), 120);

    expect(screen.getByText('3', { selector: 'output' })).toBeInTheDocument();
  });
});

describe('ChuteView weighings of the day', () => {
  it('shows how many animals were weighed today', async () => {
    const { animals } = await renderChute();
    const weighed = animals.filter((animal) => animal.weighedToday).length;

    const progress = screen.getByRole('progressbar', { name: 'Pesados hoy' });
    expect(progress).toHaveAttribute('aria-valuenow', String(weighed));
    expect(progress).toHaveAttribute('aria-valuemax', String(animals.length));
    expect(screen.getByText(`Pesados hoy: ${weighed} de ${animals.length}`)).toBeInTheDocument();
  });

  it('says on the card whether the animal was weighed today, with its weight, or is still pending', async () => {
    const { user, animals } = await renderChute();

    expect(screen.getByText(`Pesado hoy · ${formatWeight(animals[0].currentWeightKg)}`, ON_TOP)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(tagOnCard('104')).toBeInTheDocument();
    expect(screen.getByText('Pendiente de pesar hoy', ON_TOP)).toBeInTheDocument();
  });

  it('moves to the next animal still pending after saving, skipping the ones weighed today', async () => {
    const { user } = await renderChute();

    await user.click(saveButton());

    expect(await screen.findByText(/^Caravana #101 registrada/)).toBeInTheDocument();
    expect(tagOnCard('104')).toBeInTheDocument();
  });

  it('goes back to the first pending animal after saving the last one in line', async () => {
    const { user, search } = await renderChute();

    await user.type(search, '130{Enter}');
    await user.click(saveButton());

    expect(await screen.findByText(/^Caravana #130 registrada/)).toBeInTheDocument();
    expect(tagOnCard('104')).toBeInTheDocument();
  });

  it('lists the pending tags on demand, and jumps to the one tapped', async () => {
    const { user, animals } = await renderChute();
    const pending = animals.filter((animal) => !animal.weighedToday);
    const toggle = screen.getByRole('button', { name: `Ver pendientes (${pending.length})` });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const list = screen.getByRole('list', { name: 'Caravanas pendientes' });
    expect(within(list).getAllByRole('button').map((button) => button.textContent?.slice(0, 4))).toEqual(pending.map((animal) => `#${animal.tag}`));

    await user.click(within(list).getByRole('button', { name: /^#120/ }));

    expect(tagOnCard('120')).toHaveFocus();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('marks the tags weighed today in the search results', async () => {
    const { user, search } = await renderChute();

    await user.type(search, '10');

    expect(screen.getByRole('button', { name: /^#101/ })).toHaveTextContent('Pesado hoy');
    expect(screen.getByRole('button', { name: /^#104/ })).not.toHaveTextContent('Pesado hoy');
  });

  it('says when every animal is weighed today, instead of offering the pending list', async () => {
    await renderChute({}, (animal) => ({ ...animal, weighedToday: true }));

    expect(screen.getByText('✓ Todos los animales pesados hoy')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Ver pendientes/ })).not.toBeInTheDocument();
  });
});
