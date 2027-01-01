/** 絞り込みに出すか決める、条件の件数と選択。 */
type CountedChoice = {
  /** 条件に当たる件数。 */
  readonly count: number;
  /** 条件を選んでいるか。 */
  readonly selected: boolean;
};

/** 件数が1件以上の条件と、選んでいる条件だけを、元の順のまま残す。 */
export const shownTags = <Choice extends CountedChoice>(
  choices: readonly Choice[],
): readonly Choice[] =>
  choices.filter(({ count, selected }) => count > 0 || selected);

/** 選択を外すと、絞り込みに出なくなるか。 */
export const isVanishing = ({ count, selected }: CountedChoice): boolean =>
  count === 0 && selected;
