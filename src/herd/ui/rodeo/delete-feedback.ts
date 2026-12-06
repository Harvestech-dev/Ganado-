import { AnimalNotDeletableError } from '../../application/delete-animal';

/** What to tell the user when a confirmed deletion is refused or fails. */
export function deleteErrorMessage(error: unknown): string {
  if (error instanceof AnimalNotDeletableError) {
    return 'Ya no se puede eliminar: tiene otras pesadas además de la de ingreso. Si salió del lote, dalo de baja.';
  }
  return 'No se pudo eliminar. Probá de nuevo.';
}
