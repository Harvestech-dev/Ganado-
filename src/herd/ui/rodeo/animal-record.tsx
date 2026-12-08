import { useState } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { formatDate } from '../../../shared/ui/date';
import { formatGain, formatKg, formatWeight } from '../../../shared/ui/format';
import { Panel } from '../../../shared/ui/panel';
import { StatusBadge } from '../status-badge';
import { deleteErrorMessage } from './delete-feedback';
import { BackToHerd, RecordHeader, RecordItem, WeighingHistory } from './record-parts';

interface AnimalRecordProps {
  animal: AnimalOverview;
  onEdit(): void;
  onExit(): void;
  onDelete(): Promise<void>;
  onBack(): void;
}

const SECONDARY = 'min-h-14 rounded-control border-2 border-outline bg-surface px-6 font-headline text-lg font-bold text-ink hover:bg-surface-low';

/** The animal's record: its data, its weighing history (as a chart and as a table) and what can be done with it. */
export function AnimalRecord({ animal, onEdit, onExit, onDelete, onBack }: AnimalRecordProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDelete();
    } catch (error) {
      setDeleteError(deleteErrorMessage(error));
      setDeleting(false);
    }
  };

  const cancelDelete = () => {
    setConfirmingDelete(false);
    setDeleteError(null);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackToHerd onBack={onBack} />

      <Panel>
        <RecordHeader animal={animal} aside={<StatusBadge status={animal.status} />} />

        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <RecordItem label="RFID">{animal.rfid ?? '—'}</RecordItem>
          <RecordItem label="Origen o proveedor">{animal.origin ?? '—'}</RecordItem>
          <RecordItem label="Ingreso">
            {formatDate(animal.entryDate)} · {formatWeight(animal.entryWeightKg)}
          </RecordItem>
          <RecordItem label="Último peso">
            {formatWeight(animal.currentWeightKg)} · {formatDate(animal.lastWeighedAt)}
          </RecordItem>
          <RecordItem label="GDP último período">{formatGain(animal.dailyGainKg)}</RecordItem>
          <RecordItem label="Esperado hoy">{formatKg(animal.projectedWeightTodayKg)}</RecordItem>
        </dl>

        <div className="flex flex-wrap gap-3 border-t border-outline-soft pt-4">
          <button type="button" onClick={onEdit} className={SECONDARY}>
            Corregir datos
          </button>
          <button type="button" onClick={onExit} className={SECONDARY}>
            Dar de baja
          </button>
          {animal.deletable && !confirmingDelete && (
            <button type="button" onClick={() => setConfirmingDelete(true)} className={`${SECONDARY} border-error text-error`}>
              Eliminar
            </button>
          )}
        </div>
        {confirmingDelete && (
          <div role="alert" className="space-y-3 rounded-control border-2 border-error bg-error-soft p-4">
            <p className="font-bold text-ink">
              ¿Eliminar #{animal.tag}? Usalo solo si se cargó por error: se borran el animal y su pesada de ingreso, y no se puede deshacer.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deleting}
                className="min-h-14 rounded-control bg-error px-6 font-headline text-lg font-extrabold text-on-error disabled:opacity-60"
              >
                Sí, eliminar
              </button>
              <button type="button" onClick={cancelDelete} className={SECONDARY}>
                No, volver
              </button>
            </div>
            {deleteError && <p className="font-headline font-bold text-error">✕ {deleteError}</p>}
          </div>
        )}
      </Panel>

      <WeighingHistory curve={animal.weightCurve} />
    </div>
  );
}
