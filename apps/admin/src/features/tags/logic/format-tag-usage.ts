type UsageEntry = {
  /** 種別と件数を表す文言。 */
  readonly label: string;
  /** この種別での使用件数。 */
  readonly count: number;
};

type UsageOptions = {
  /** 種別ごとの件数。 */
  readonly entries: readonly UsageEntry[];
  /** 複数の種別をつなぐ区切り文字。 */
  readonly separator: string;
  /** どの種別でも使われていないときの文言。 */
  readonly unusedLabel: string;
};

/** 使われているコンテンツ種別と件数を並べ、すべて0件なら未使用を返す。 */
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
