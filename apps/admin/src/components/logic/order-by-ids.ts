/** ID を持つ行。 */
export type Identified = {
  /** 行の ID。 */
  readonly id: string;
};

/** 並べ直しを送っている間、送った ID の順に行を並べる(送った後に増えた行は後ろに付ける)。 */
export const orderByIds = <Item extends Identified>(
  items: readonly Item[],
  order: readonly string[] | undefined,
): readonly Item[] => {
  if (order === undefined) {
    return items;
  }

  const positions = new Map(order.map((id, position) => [id, position]));
  const rank = ({ id }: Item): number => positions.get(id) ?? order.length;

  return items.toSorted((a, b) => rank(a) - rank(b));
};
