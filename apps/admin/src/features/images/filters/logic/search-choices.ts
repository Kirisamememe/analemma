type Named = {
  /** 候補に表示する名前。 */
  name: string;
};

type Search = {
  /** 検索欄に入力した文字列。 */
  query: string;
  /** 検索欄を出しているか。 */
  searchable: boolean;
};

/** 検索欄を出している間だけ、検索の文字列に名前が合う候補に絞る。 */
export const searchChoices = <Choice extends Named>(
  choices: readonly Choice[],
  { query, searchable }: Search,
): readonly Choice[] =>
  searchable
    ? choices.filter(({ name }) => name.includes(query.trim()))
    : choices;
