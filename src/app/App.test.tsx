// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInMemoryHerdStore } from '../herd/infrastructure/in-memory-herd-store';
import { createPilotSeed } from '../herd/infrastructure/seed';
import { App } from './App';
import { assembleAppContainer, type AppContainer } from './composition-root';

/** The real use cases on the pilot lot, kept in memory. */
function pilotContainer(): AppContainer {
  const clock = () => new Date();
  return assembleAppContainer(createInMemoryHerdStore(createPilotSeed(clock())), clock);
}

/** The same container, with the lot reads going through a spy the test can make fail. */
function withSpiedLoad(container: AppContainer) {
  const getLotOverview = vi.fn(container.herd.getLotOverview);
  return { getLotOverview, container: { ...container, herd: { ...container.herd, getLotOverview } } };
}

const lotHeader = /Lote piloto #1 · Control de peso/;

/** The app opens in chute mode; this leaves it for the full app, which then lands on Rodeo. */
async function leaveChute(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Salir de manga' }));
  await screen.findByText(lotHeader);
}

const chuteHeading = () => screen.getByRole('heading', { level: 1, name: 'Modo manga · Lote piloto #1' });

describe('chute mode', () => {
  it('never shows the app header or the menu on the chute, not even while the lot loads', async () => {
    render(<App container={pilotContainer()} />);

    expect(screen.getByText('Cargando lote…')).toBeInTheDocument();
    expect(screen.queryByText(/Control de peso y gestión económica/)).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Modos de operación' })).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Salir de manga' })).toBeInTheDocument();
  });

  it('opens on the chute with nothing above it but the lot, the progress and the way out', async () => {
    render(<App container={pilotContainer()} />);

    expect(await screen.findByRole('button', { name: 'Salir de manga' })).toBeInTheDocument();
    expect(chuteHeading()).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Pesados hoy' })).toBeInTheDocument();
    expect(screen.queryByText(lotHeader)).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Modos de operación' })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Modo noche' })).not.toBeInTheDocument();
  });

  it('leaves for Rodeo when the app opened on the chute, with the menu back and the focus on the page', async () => {
    const user = userEvent.setup();
    render(<App container={pilotContainer()} />);

    await leaveChute(user);

    expect(screen.getByRole('heading', { name: 'Rodeo · Lote piloto #1' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Rodeo' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('switch', { name: 'Modo noche' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('goes back to the mode it was opened from, and puts the focus on the chute on the way in', async () => {
    const user = userEvent.setup();
    render(<App container={pilotContainer()} />);
    await leaveChute(user);
    await user.click(screen.getByRole('tab', { name: 'Simulador' }));

    await user.click(screen.getByRole('tab', { name: 'Modo manga' }));

    expect(chuteHeading()).toHaveFocus();
    expect(screen.queryByRole('navigation', { name: 'Modos de operación' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Salir de manga' }));

    expect(screen.getByRole('combobox', { name: 'Animal o lote' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Simulador' })).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps the weight typed when leaving the chute and coming back, so leaving by mistake loses nothing', async () => {
    const user = userEvent.setup();
    render(<App container={pilotContainer()} />);
    const weightBox = await screen.findByRole('textbox', { name: 'Peso actual' });
    await user.clear(weightBox);
    await user.type(weightBox, '412');

    await leaveChute(user);
    await user.click(screen.getByRole('tab', { name: 'Modo manga' }));

    expect(screen.getByRole('textbox', { name: 'Peso actual' })).toHaveValue('412');
  });
});

describe('App', () => {
  it('moves between the operating modes with the tabs', async () => {
    const user = userEvent.setup();
    render(<App container={pilotContainer()} />);
    await leaveChute(user);

    await user.click(screen.getByRole('tab', { name: /^Dashboard/ }));

    expect(screen.getByRole('heading', { name: 'Resumen productivo del lote' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Dashboard/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Rodeo' })).toHaveAttribute('aria-selected', 'false');
  });

  it('opens the mobile menu, and closes it once a mode is chosen', async () => {
    const user = userEvent.setup();
    render(<App container={pilotContainer()} />);
    await leaveChute(user);
    const toggle = screen.getByRole('button', { name: 'Menú' });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('tab', { name: 'Rodeo' }));

    expect(screen.getByRole('heading', { name: 'Rodeo · Lote piloto #1' })).toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the mobile menu with Escape and returns focus to its button', async () => {
    const user = userEvent.setup();
    render(<App container={pilotContainer()} />);
    await leaveChute(user);
    const toggle = screen.getByRole('button', { name: 'Menú' });

    await user.click(toggle);
    await user.click(screen.getByRole('tab', { name: 'Simulador' }));
    await user.click(toggle);
    screen.getByRole('tab', { name: /^Dashboard/ }).focus();
    await user.keyboard('{Escape}');

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('says on the mobile menu bar which mode is open', async () => {
    const user = userEvent.setup();
    render(<App container={pilotContainer()} />);
    await leaveChute(user);
    const toggle = screen.getByRole('button', { name: 'Menú' });

    expect(toggle).toHaveAccessibleDescription('Rodeo');
    await user.click(toggle);
    await user.click(screen.getByRole('tab', { name: 'Configuración' }));

    expect(toggle).toHaveAccessibleDescription('Configuración');
  });

  it('shows the alert count on the mobile menu bar, as a shortcut to the dashboard', async () => {
    const user = userEvent.setup();
    const container = pilotContainer();
    const { summary } = await container.herd.getLotOverview({ lotId: container.lotId });
    render(<App container={container} />);
    await leaveChute(user);
    const shortcut = screen.getByRole('button', { name: `Dashboard: ${summary.attentionCount} alertas` });

    await user.click(shortcut);

    expect(screen.getByRole('heading', { name: 'Resumen productivo del lote' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Menú' })).toHaveAccessibleDescription('Dashboard');
    expect(screen.queryByRole('button', { name: /^Dashboard: / })).not.toBeInTheDocument();
  });

  it('says when the lot cannot be opened, and opens it on retry', async () => {
    const user = userEvent.setup();
    const { container, getLotOverview } = withSpiedLoad(pilotContainer());
    getLotOverview.mockRejectedValueOnce(new Error('lot read failed'));
    render(<App container={container} />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No se pudo abrir el lote. Probá de nuevo; si sigue fallando, recargá la página.');
    expect(screen.queryByText('Cargando lote…')).not.toBeInTheDocument();

    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('button', { name: 'Salir de manga' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('reports a deletion as done when only the reload after it fails, and says the screen is out of date', async () => {
    const user = userEvent.setup();
    const pilot = pilotContainer();
    await pilot.herd.registerAnimal({ lotId: pilot.lotId, details: { tag: 'P1', sex: 'male' }, entryDate: new Date(), entryWeightKg: 250 });
    const { container, getLotOverview } = withSpiedLoad(pilot);
    render(<App container={container} />);

    await leaveChute(user);
    await user.click(await screen.findByRole('button', { name: /^#P1(?!\d)/ }));
    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    getLotOverview.mockRejectedValueOnce(new Error('reload failed'));
    await user.click(screen.getByRole('button', { name: 'Sí, eliminar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Se guardó, pero la pantalla no se pudo actualizar. Recargá para ver los datos al día.',
    );
    expect(screen.getByText('✓ Caravana #P1 eliminada.')).toBeInTheDocument();
    expect(screen.queryByText(/No se pudo eliminar/)).not.toBeInTheDocument();
    const stored = await pilot.herd.getLotOverview({ lotId: pilot.lotId });
    expect(stored.animals.some((animal) => animal.tag === 'P1')).toBe(false);
  });
});

describe('night mode', () => {
  const html = document.documentElement;

  afterEach(() => {
    localStorage.clear();
    delete html.dataset.theme;
  });

  it('starts in Día and turns Noche on and off with the switch', async () => {
    const user = userEvent.setup();
    render(<App container={pilotContainer()} />);
    await leaveChute(user);
    const nightMode = screen.getByRole('switch', { name: 'Modo noche' });

    expect(nightMode).not.toBeChecked();
    expect(html).toHaveAttribute('data-theme', 'light');

    await user.click(nightMode);

    expect(nightMode).toBeChecked();
    expect(html).toHaveAttribute('data-theme', 'dark');

    await user.click(nightMode);

    expect(nightMode).not.toBeChecked();
    expect(html).toHaveAttribute('data-theme', 'light');
  });

  it('remembers the choice on the next visit', async () => {
    const user = userEvent.setup();
    const firstVisit = render(<App container={pilotContainer()} />);
    await leaveChute(user);
    await user.click(screen.getByRole('switch', { name: 'Modo noche' }));
    firstVisit.unmount();
    delete html.dataset.theme;

    render(<App container={pilotContainer()} />);
    await leaveChute(user);

    expect(screen.getByRole('switch', { name: 'Modo noche' })).toBeChecked();
    expect(html).toHaveAttribute('data-theme', 'dark');
  });
});

describe('sale simulator', () => {
  const statusOrder = [
    ['critical', 'Crítico'],
    ['warning', 'Alerta'],
    ['ok', 'En rango'],
    ['excellent', 'Excelente'],
    ['insufficient-data', 'Sin datos'],
  ] as const;

  async function openSimulator() {
    const user = userEvent.setup();
    const container = pilotContainer();
    const { animals } = await container.herd.getLotOverview({ lotId: container.lotId });
    render(<App container={container} />);
    await leaveChute(user);
    await user.click(screen.getByRole('tab', { name: 'Simulador' }));
    return { user, animals, select: screen.getByRole('combobox', { name: 'Animal o lote' }) };
  }

  it('lists the animals grouped by status, the critical ones first, below the lot average', async () => {
    const { animals, select } = await openSimulator();

    const expected = statusOrder
      .map(([status, label]) => ({ label, tags: animals.filter((a) => a.status === status).map((a) => `#${a.tag}`) }))
      .filter((group) => group.tags.length > 0)
      .map(({ label, tags }) => ({ label: `${label} (${tags.length})`, tags }));
    const groups = [...select.querySelectorAll('optgroup')].map((group) => ({
      label: group.label,
      tags: [...group.querySelectorAll('option')].map((option) => option.textContent!.split(' ')[0]),
    }));

    expect(select.firstElementChild).toHaveTextContent(/^Promedio del lote/);
    expect(select.querySelectorAll('option')).toHaveLength(animals.length + 1);
    expect(groups).toEqual(expected);
    expect(groups[0].label).toMatch(/^Crítico/);
  });

  it("shows the selected animal's status next to the selector", async () => {
    const { user, animals, select } = await openSimulator();
    const critical = animals.find((a) => a.status === 'critical')!;
    const other = animals.find((a) => a.status !== 'critical' && a.status !== 'insufficient-data')!;
    const otherLabel = statusOrder.find(([status]) => status === other.status)![1];

    expect(select).not.toHaveAttribute('aria-describedby');

    await user.selectOptions(select, critical.id);
    expect(select).toHaveAccessibleDescription('Crítico');

    await user.selectOptions(select, other.id);
    expect(select).toHaveAccessibleDescription(otherLabel);

    await user.selectOptions(select, 'lot');
    expect(select).not.toHaveAttribute('aria-describedby');
  });
});
