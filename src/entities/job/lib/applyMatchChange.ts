type Savable = {
  id: string;
  saved: boolean;
};

// Same shape as a Convex Result; generic over the error so it fits Convex's exact error codes.
type SavableList<T, E> =
  | { ok: true; data: T[] }
  | { ok: false; error: E };

/** The cached match list with one match's saved flag set: the optimistic update for saving. */
export function withSavedFlag<T extends Savable, E>(
  list: SavableList<T, E>,
  id: string,
  saved: boolean,
): SavableList<T, E> {
  if (!list.ok) return list;
  return {
    ok: true,
    data: list.data.map((match) => (match.id === id ? { ...match, saved } : match)),
  };
}

/** The cached match list without one match: the optimistic update for removing. */
export function withoutMatch<T extends Savable, E>(list: SavableList<T, E>, id: string): SavableList<T, E> {
  if (!list.ok) return list;
  return {
    ok: true,
    data: list.data.filter((match) => match.id !== id),
  };
}
