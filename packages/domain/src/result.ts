/** Résultat d'une opération qui peut échouer de façon attendue (les exceptions sont réservées aux bugs). */
export type Result<T, E> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

// Throwaway change (no test) to prove that ticket-hygiene fails.
