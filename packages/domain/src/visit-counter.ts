import { err, ok, type Result } from './result';

export type VisitCounterError = 'INVALID_COUNTER';

/** Interprète la valeur brute stockée d'un compteur de visites ; une valeur absente vaut 0. */
export const parseVisitCounter = (raw: string | null): Result<number, VisitCounterError> => {
  if (raw === null) return ok(0);
  if (!/^\d{1,9}$/.test(raw)) return err('INVALID_COUNTER');
  return ok(Number(raw));
};
