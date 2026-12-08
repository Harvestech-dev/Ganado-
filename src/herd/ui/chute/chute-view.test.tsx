// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getLotOverview } from '../../application/get-lot-overview';
import { createInMemoryHerdStore } from '../../infrastructure/in-memory-herd-store';
import { createPilotSeed, PILOT_LOT_ID } from '../../infrastructure/seed';
import { ChuteView } from './chute-view';

/** The 30 calves of the pilot lot, #101 to #130, in that order. */
async function pilotAnimals() {
  const clock = () => new Date();
  const store = createInMemoryHerdStore(createPilotSeed(clock()));
  return (await getLotOverview({ ...store, clock })({ lotId: PILOT_LOT_ID })).animals;
}

/** Renders the chute on the pilot lot; `retag` maps a pilot tag to another one, for tags the pilot does not have. */
async function renderChute(retag: Record<string, string> = {}) {
  const user = userEvent.setup();
  const animals = (await pilotAnimals()).map((animal) => ({ ...animal, tag: retag[animal.tag] ?? animal.tag }));
  render(<ChuteView animals={animals} onRegister={vi.fn()} />);
  return { user, search: screen.getByRole('textbox', { name: 'Ir a caravana' }) };
}

const tagOnCard = (tag: string) => screen.getByText(`#${tag}`, { selector: 'p' });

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
