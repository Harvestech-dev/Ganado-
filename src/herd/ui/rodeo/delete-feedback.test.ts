import { describe, expect, it } from 'vitest';
import { AnimalNotDeletableError } from '../../application/delete-animal';
import { deleteErrorMessage } from './delete-feedback';

describe('deleteErrorMessage', () => {
  it('explains why an animal with other weighings cannot be deleted, and what to do instead', () => {
    expect(deleteErrorMessage(new AnimalNotDeletableError('a1'))).toBe(
      'Ya no se puede eliminar: tiene otras pesadas además de la de ingreso. Si salió del lote, dalo de baja.',
    );
  });

  it('asks to try again on any other failure', () => {
    expect(deleteErrorMessage(new Error('disk full'))).toBe('No se pudo eliminar. Probá de nuevo.');
  });
});
