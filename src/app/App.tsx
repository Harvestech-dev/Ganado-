import { useMemo, useState } from 'react';
import { SimulatorView } from '../economics/ui/simulator-view';
import { ChuteView } from '../herd/ui/chute/chute-view';
import { DashboardView } from '../herd/ui/dashboard/dashboard-view';
import { RodeoView } from '../herd/ui/rodeo/rodeo-view';
import { LotSettingsView } from '../herd/ui/settings/lot-settings-view';
import { useHerd } from '../herd/ui/use-herd';
import { ColorSchemeSwitch } from '../shared/ui/color-scheme-switch';
import { useColorScheme } from '../shared/ui/color-scheme';
import type { AppContainer } from './composition-root';
import { MainNav, type NavItem } from './main-nav';
import { toSimulationSubjects } from './simulation-subjects';

type Tab = 'chute' | 'herd' | 'dashboard' | 'simulator' | 'settings';

export function App({ container }: { container: AppContainer }) {
  const [tab, setTab] = useState<Tab>('chute');
  const { overview, loadFailed, reload, ...actions } = useHerd(container.herd, container.lotId);
  const subjects = useMemo(() => (overview ? toSimulationSubjects(overview) : []), [overview]);
  const [colorScheme, setColorScheme] = useColorScheme();

  const tabs: Array<NavItem<Tab>> = [
    { id: 'chute', label: 'Modo manga' },
    { id: 'herd', label: 'Rodeo' },
    {
      id: 'dashboard',
      label: 'Dashboard',
      alerts: overview?.summary.attentionCount,
    },
    { id: 'simulator', label: 'Simulador' },
    { id: 'settings', label: 'Configuración' },
  ];

  return (
    <div className="flex min-h-screen flex-col border-t-[6px] border-trigo">
      <header className="border-b border-outline-soft bg-surface px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="leading-none">
              <img src="/ganado-logo-horizontal.svg" alt="GANADO$" className="h-9 w-auto dark:hidden" />
              <img src="/ganado-logo-horizontal-negativo.svg" alt="GANADO$" className="hidden h-9 w-auto dark:block" />
            </h1>
            <p className="font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {overview ? `${overview.lot.name} · ` : ''}Control de peso y gestión económica
            </p>
          </div>
          <ColorSchemeSwitch scheme={colorScheme} onChange={setColorScheme} />
        </div>
      </header>

      <MainNav items={tabs} active={tab} onSelect={setTab} />

      <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
        {overview && loadFailed && <OutOfDateAlert />}
        {!overview ? (
          loadFailed ? (
            <LoadFailedAlert onRetry={reload} />
          ) : (
            <p role="status" className="text-center text-ink-muted">
              Cargando lote…
            </p>
          )
        ) : tab === 'chute' ? (
          <ChuteView animals={overview.animals} onRegister={actions.registerWeighing} />
        ) : tab === 'herd' ? (
          <RodeoView overview={overview} actions={actions} />
        ) : tab === 'dashboard' ? (
          <DashboardView overview={overview} />
        ) : tab === 'simulator' ? (
          <SimulatorView subjects={subjects} lotDailyCost={overview.lot.dailyCostPerHead} simulate={container.economics.simulateSale} />
        ) : (
          <LotSettingsView lot={overview.lot} onSave={actions.updateLotSettings} />
        )}
      </main>
    </div>
  );
}

/** Shown when a change was saved but the lot could not be reloaded, so nobody redoes a change that already happened. */
function OutOfDateAlert() {
  return (
    <div role="alert" className="mx-auto mb-4 flex max-w-3xl flex-wrap items-center gap-3 rounded-control border-2 border-error bg-error-soft p-4">
      <p className="flex-1 font-bold text-ink">Se guardó, pero la pantalla no se pudo actualizar. Recargá para ver los datos al día.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-14 rounded-control bg-error px-6 font-headline text-lg font-extrabold text-on-error"
      >
        Recargar
      </button>
    </div>
  );
}

/** Shown when the lot could not be opened, instead of leaving "Cargando lote…" on screen forever. */
function LoadFailedAlert({ onRetry }: { onRetry(): void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 rounded-control border-2 border-error bg-error-soft p-4">
      <p className="flex-1 font-bold text-ink">No se pudo abrir el lote. Probá de nuevo; si sigue fallando, recargá la página.</p>
      <button type="button" onClick={onRetry} className="min-h-14 rounded-control bg-error px-6 font-headline text-lg font-extrabold text-on-error">
        Reintentar
      </button>
    </div>
  );
}
