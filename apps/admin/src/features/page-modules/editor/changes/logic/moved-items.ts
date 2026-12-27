/** 並べ替えの前後の、要素の ID の並び。 */
type Order = {
  /** 保存したときの並び。 */
  readonly before: readonly string[];
  /** 今の並び。 */
  readonly after: readonly string[];
};

/** 動かさなかったとみなす要素の並び。 */
type Chain = {
  /** 要素の ID。 */
  readonly ids: readonly string[];
  /** 位置の変わらない要素の数。 */
  readonly settled: number;
};

const isBetter = (left: Chain, right: Chain): boolean =>
  left.ids.length === right.ids.length
    ? left.settled > right.settled
    : left.ids.length > right.ids.length;

const longest = (chains: readonly Chain[]): Chain =>
  chains.reduce((best, chain) => (isBetter(chain, best) ? chain : best), {
    ids: [],
    settled: 0,
  });

/** 並べ替えで動かした要素を、できるだけ少なく、位置の変わったものから選ぶ。 */
export const findMovedItems = ({ before, after }: Order): readonly string[] => {
  const kept = after.filter((id) => before.includes(id));
  const chains: Chain[] = [];

  for (const [index, id] of kept.entries()) {
    const earlier = longest(
      chains.filter(
        (_, at) =>
          at < index && before.indexOf(kept[at] ?? "") < before.indexOf(id),
      ),
    );

    chains.push({
      ids: [...earlier.ids, id],
      settled:
        earlier.settled + (before.indexOf(id) === after.indexOf(id) ? 1 : 0),
    });
  }

  const still = new Set(longest(chains).ids);

  return kept.filter((id) => !still.has(id));
};
