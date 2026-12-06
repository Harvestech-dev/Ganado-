import { useMemo, useState } from 'react';
import { SimulatorView } from '../economics/ui/simulator-view';
import { ChuteView } from '../herd/ui/chute/chute-view';
import { DashboardView } from '../herd/ui/dashboard/dashboard-view';
import { RodeoView } from '../herd/ui/rodeo/rodeo-view';
import { LotSettingsView } from '../herd/ui/settings/lot-settings-view';
import { useHerd } from '../herd/ui/use-herd';
import type { AppContainer } from './composition-root';
import { toSimulationSubjects } from './simulation-subjects';

type Tab = 'chute' | 'herd' | 'dashboard' | 'simulator' | 'settings';

export function App({ container }: { container: AppContainer }) {
  const [tab, setTab] = useState<Tab>('chute');
  const { overview, loadFailed, reload, ...actions } = useHerd(container.herd, container.lotId);
  const subjects = useMemo(() => (overview ? toSimulationSubjects(overview) : []), [overview]);

  const tabs: Array<{ id: Tab; label: string; badge?: string }> = [
    { id: 'chute', label: 'Modo manga' },
    { id: 'herd', label: 'Rodeo' },
    {
      id: 'dashboard',
      label: 'Dashboard',
      badge: overview ? `${overview.summary.attentionCount} alertas` : undefined,
    },
    { id: 'simulator', label: 'Simulador' },
    { id: 'settings', label: 'Configuración' },
  ];

  return (
    <div className="flex min-h-screen flex-col border-t-[6px] border-primary">
      <header className="border-b border-outline-soft bg-surface px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-headline text-3xl font-extrabold leading-none tracking-tight">
              GANADO<span className="text-primary">$</span>
            </h1>
            <p className="font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {overview ? `${overview.lot.name} · ` : ''}Control de peso y gestión económica
            </p>
          </div>
        </div>
      </header>

      <nav aria-label="Modos de operación" className="border-b border-outline-soft bg-surface px-6">
        <div role="tablist" className="mx-auto flex max-w-7xl gap-2 overflow-x-auto py-2">
          {tabs.map(({ id, label, badge }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={`inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-control border px-6 font-headline font-bold transition-colors ${
                  active
                    ? 'border-primary bg-primary text-white shadow-lift'
                    : 'border-outline-soft bg-surface text-ink-muted hover:bg-surface-low hover:text-ink'
                }`}
              >
                {label}
                {badge && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs tabular-nums ${
                      active ? 'bg-surface text-ink' : 'bg-primary-soft text-primary-ink'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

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
        className="min-h-14 rounded-control bg-error px-6 font-headline text-lg font-extrabold text-white"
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
      <button type="button" onClick={onRetry} className="min-h-14 rounded-control bg-error px-6 font-headline text-lg font-extrabold text-white">
        Reintentar
      </button>
    </div>
  );
}
