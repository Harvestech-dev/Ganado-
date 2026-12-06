import type { ExitedAnimalOverview } from '../../application/animal-overview';
import { formatDate } from '../../../shared/ui/date';
import { formatWeight } from '../../../shared/ui/format';
import { Panel } from '../../../shared/ui/panel';
import { exitReasonLabel } from './labels';
import { BackToHerd, RecordHeader, RecordItem, WeighingHistory } from './record-parts';

/** Read-only record of an exited animal: its data, why and when it left, and its whole weighing history. */
export function ExitedAnimalRecord({ animal, onBack }: { animal: ExitedAnimalOverview; onBack(): void }) {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackToHerd onBack={onBack} />

      <Panel>
        <RecordHeader
          animal={animal}
          aside={
            <span className="rounded-control border-2 border-outline px-3 py-1 font-headline text-base font-bold text-ink">
              Baja · {exitReasonLabel(animal.exit.reason)}
            </span>
          }
        />
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <RecordItem label="RFID">{animal.rfid ?? '—'}</RecordItem>
          <RecordItem label="Origen o proveedor">{animal.origin ?? '—'}</RecordItem>
          <RecordItem label="Ingreso">
            {formatDate(animal.entryDate)} · {formatWeight(animal.entryWeightKg)}
          </RecordItem>
          <RecordItem label="Baja">
            {exitReasonLabel(animal.exit.reason)} el {formatDate(animal.exit.date)}
          </RecordItem>
          <RecordItem label="Último peso">{formatWeight(animal.lastWeightKg)}</RecordItem>
        </dl>
        <p className="text-base text-ink-muted">Ya no está en la manga ni en los indicadores del lote. Sus datos quedan solo para consulta.</p>
      </Panel>

      <WeighingHistory curve={animal.weightCurve} />
    </div>
  );
}
