// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MainNav, type NavItem } from './main-nav';

type Mode = 'chute' | 'dashboard';

function renderNav({ alerts, active = 'chute' }: { alerts?: number; active?: Mode }) {
  const items: Array<NavItem<Mode>> = [
    { id: 'chute', label: 'Modo manga' },
    { id: 'dashboard', label: 'Dashboard', alerts },
  ];
  const onSelect = vi.fn();
  render(<MainNav items={items} active={active} onSelect={onSelect} />);
  return { onSelect };
}

const bell = () => screen.queryByRole('button', { name: /^Dashboard: / });

describe('MainNav alert bell', () => {
  it('shows the alert count in a bell on the phone bar, and opens its mode when tapped', async () => {
    const { onSelect } = renderNav({ alerts: 3 });

    expect(bell()).toHaveAccessibleName('Dashboard: 3 alertas');
    expect(bell()).toHaveTextContent('3');
    await userEvent.setup().click(bell()!);

    expect(onSelect).toHaveBeenCalledWith('dashboard');
  });

  it('caps the number in the bell at 99+, while its name keeps the real count', () => {
    renderNav({ alerts: 120 });

    expect(bell()).toHaveAccessibleName('Dashboard: 120 alertas');
    expect(bell()).toHaveTextContent('99+');
  });

  it('shows no bell when there are no alerts', () => {
    renderNav({ alerts: 0 });
    expect(bell()).not.toBeInTheDocument();
  });

  it('shows no bell while the mode with the alerts is open', () => {
    renderNav({ alerts: 3, active: 'dashboard' });
    expect(bell()).not.toBeInTheDocument();
  });

  it('keeps the alert count on the tab, zero included', () => {
    renderNav({ alerts: 0 });
    expect(screen.getByRole('tab', { name: /^Dashboard/ })).toHaveTextContent('0 alertas');
  });
});
