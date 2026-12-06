import { useEffect, useState } from 'react';
import type { LotOverview } from '../../application/get-lot-overview';
import type { HerdActions } from '../use-herd';
import { Panel } from '../../../shared/ui/panel';
import { emptyAnimalForm, toDetails, toEntry, type AnimalFormValues } from './animal-form';
import { AnimalEditor } from './animal-editor';
import { AnimalList } from './animal-list';

interface RodeoViewProps {
  overview: LotOverview;
  actions: Pick<HerdActions, 'registerAnimal' | 'updateAnimal' | 'registerAnimalExit' | 'deleteAnimal'>;
}

type Screen = { kind: 'list' } | { kind: 'register' };

/** Container: the herd of the lot — list and search, register. */
export function RodeoView({ overview, actions }: RodeoViewProps) {
  const [screen, setScreen] = useState<Screen>({ kind: 'list' });
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const register = async (values: AnimalFormValues) => {
    const animal = await actions.registerAnimal({ lotId: overview.lot.id, details: toDetails(values), ...toEntry(values) });
    setNotice(`Caravana #${animal.tag} registrada.`);
    setScreen({ kind: 'list' });
  };

  if (screen.kind === 'register') {
    return (
      <div className="mx-auto max-w-2xl">
        <Panel title="Nuevo animal" lede={`Se suma a ${overview.lot.name}.`}>
          <AnimalEditor mode="register" initial={emptyAnimalForm(new Date())} onSubmit={register} onCancel={() => setScreen({ kind: 'list' })} />
        </Panel>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-headline text-2xl font-extrabold tracking-tight">Rodeo · {overview.lot.name}</h2>
        <button
          type="button"
          onClick={() => setScreen({ kind: 'register' })}
          className="min-h-14 rounded-control bg-primary px-6 font-headline text-lg font-extrabold text-white shadow-lift hover:bg-primary-hover"
        >
          + Nuevo animal
        </button>
      </div>
      <div role="status" aria-live="polite">
        {notice && (
          <p className="rounded-control border border-positive bg-positive-soft px-5 py-3 font-headline font-bold text-positive-ink">✓ {notice}</p>
        )}
      </div>
      <AnimalList animals={overview.animals} exitedAnimals={overview.exitedAnimals} query={query} onQueryChange={setQuery} onSelect={() => {}} />
    </div>
  );
}
