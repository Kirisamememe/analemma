const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

const LETTER_OR_NUMBER = /^[\p{L}\p{N}]/v;

/** カバーの無い記事に出す、タイトルの頭の1文字(無ければ undefined)。 */
export const initialOf = (title: string): string | undefined => {
  for (const { segment } of graphemes.segment(title)) {
    if (LETTER_OR_NUMBER.test(segment)) return segment.toLocaleUpperCase();
  }

  return undefined;
};
