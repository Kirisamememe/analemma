type UsageEntry = {
  /** 素材の型と件数を表す文言。 */
  readonly label: string;
  /** この素材の型での使用件数。 */
  readonly count: number;
};

type UsageOptions = {
  /** 素材の型ごとの件数。 */
  readonly entries: readonly UsageEntry[];
  /** 複数の素材の型をつなぐ区切り文字。 */
  readonly separator: string;
  /** どの素材の型でも使われていないときの文言。 */
  readonly unusedLabel: string;
};

/** 素材の型ごとの使用件数を表示用にまとめる。 */
export const formatTagUsage = ({
  entries,
  separator,
  unusedLabel,
}: UsageOptions): string => {
  const used = entries
    .filter(({ count }) => count > 0)
    .map(({ label }) => label);

  return used.length === 0 ? unusedLabel : used.join(separator);
};
