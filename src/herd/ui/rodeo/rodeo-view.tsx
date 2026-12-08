import { useEffect, useState, type ReactNode } from 'react';
import type { LotOverview } from '../../application/get-lot-overview';
import type { HerdActions } from '../use-herd';
import { Panel } from '../../../shared/ui/panel';
import { emptyAnimalForm, toDetails, toEntry, toFormValues, type AnimalFormValues } from './animal-form';
import { AnimalEditor } from './animal-editor';
import { AnimalList } from './animal-list';
import { AnimalRecord } from './animal-record';
import { emptyExitForm, toExitCommand, type ExitFormValues } from './exit-form';
import { ExitEditor } from './exit-editor';
import { ExitedAnimalRecord } from './exited-animal-record';

interface RodeoViewProps {
  overview: LotOverview;
  actions: Pick<HerdActions, 'registerAnimal' | 'updateAnimal' | 'registerAnimalExit' | 'deleteAnimal'>;
}

type Screen =
  | { kind: 'list' }
  | { kind: 'register' }
  | { kind: 'record' | 'edit' | 'exit'; animalId: string };

/** Container: the herd of the lot — list and search, register, record, correct, exit and delete. */
export function RodeoView({ overview, actions }: RodeoViewProps) {
  const [screen, setScreen] = useState<Screen>({ kind: 'list' });
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const toList = (message: string) => {
    setNotice(message);
    setScreen({ kind: 'list' });
  };

  const animal = 'animalId' in screen ? overview.animals.find((a) => a.id === screen.animalId) : undefined;
  const exited = 'animalId' in screen ? overview.exitedAnimals.find((a) => a.id === screen.animalId) : undefined;

  if (screen.kind === 'register') {
    const register = async (values: AnimalFormValues) => {
      const added = await actions.registerAnimal({ lotId: overview.lot.id, details: toDetails(values), ...toEntry(values) });
      toList(`Caravana #${added.tag} registrada.`);
    };
    return (
      <Form title="Nuevo animal" lede={`Se suma a ${overview.lot.name}.`}>
        <AnimalEditor mode="register" initial={emptyAnimalForm(new Date())} onSubmit={register} onCancel={() => setScreen({ kind: 'list' })} />
      </Form>
    );
  }

  if (animal && screen.kind === 'edit') {
    const backToRecord = () => setScreen({ kind: 'record', animalId: animal.id });
    const save = async (values: AnimalFormValues) => {
      await actions.updateAnimal({ animalId: animal.id, details: toDetails(values) });
      setNotice('Datos corregidos.');
      backToRecord();
    };
    return (
      <Form title={`Corregir datos de #${animal.tag}`} lede="La fecha y el peso de ingreso no se editan: son su primera pesada.">
        <AnimalEditor mode="edit" initial={toFormValues(animal)} onSubmit={save} onCancel={backToRecord} />
      </Form>
    );
  }

  if (animal && screen.kind === 'exit') {
    const exit = async (values: ExitFormValues) => {
      await actions.registerAnimalExit(toExitCommand(animal.id, values));
      toList(`Caravana #${animal.tag} dada de baja. Su historial queda en "Bajas".`);
    };
    return (
      <Form title={`Dar de baja a #${animal.tag}`}>
        <ExitEditor initial={emptyExitForm(new Date())} onSubmit={exit} onCancel={() => setScreen({ kind: 'record', animalId: animal.id })} />
      </Form>
    );
  }

  if (exited && screen.kind === 'record') {
    return <ExitedAnimalRecord animal={exited} onBack={() => setScreen({ kind: 'list' })} />;
  }

  if (animal && screen.kind === 'record') {
    return (
      <>
        <Notice text={notice} />
        <AnimalRecord
          animal={animal}
          onBack={() => setScreen({ kind: 'list' })}
          onEdit={() => setScreen({ kind: 'edit', animalId: animal.id })}
          onExit={() => setScreen({ kind: 'exit', animalId: animal.id })}
          onDelete={async () => {
            await actions.deleteAnimal({ animalId: animal.id });
            toList(`Caravana #${animal.tag} eliminada.`);
          }}
        />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-headline text-2xl font-extrabold tracking-tight">Rodeo · {overview.lot.name}</h2>
        <button
          type="button"
          onClick={() => setScreen({ kind: 'register' })}
          className="min-h-14 rounded-control bg-primary px-6 font-headline text-lg font-extrabold text-on-primary shadow-lift hover:bg-primary-hover"
        >
          + Nuevo animal
        </button>
      </div>
      <Notice text={notice} />
      <AnimalList
        animals={overview.animals}
        exitedAnimals={overview.exitedAnimals}
        query={query}
        onQueryChange={setQuery}
        onSelect={(animalId) => setScreen({ kind: 'record', animalId })}
      />
    </div>
  );
}

function Form({ title, lede, children }: { title: string; lede?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl">
      <Panel title={title} lede={lede}>
        {children}
      </Panel>
    </div>
  );
}

function Notice({ text }: { text: string | null }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-3xl">
      {text && <p className="mb-4 rounded-control border border-positive bg-positive-soft px-5 py-3 font-headline font-bold text-positive-ink">✓ {text}</p>}
    </div>
  );
}
