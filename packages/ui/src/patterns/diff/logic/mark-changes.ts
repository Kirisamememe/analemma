import { diffArrays } from "diff";

/** 1行の中の、続けて同じ見た目で出す文字。 */
export type DiffPart = {
  /** 文字。 */
  readonly text: string;
  /** 相手の行に無い文字か。 */
  readonly isMarked: boolean;
  /** 行の中での始まりの位置。 */
  readonly offset: number;
};

/** 対にした前後の行。 */
type LinePair = {
  /** 前の行。 */
  readonly before: string;
  /** 後の行。 */
  readonly after: string;
};

const MAX_EDITS = 1000; // 長い1行の書き直しで、比べるのに時間をかけすぎない
const MIN_SIMILARITY = 0.35;
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

const toCharacters = (text: string): string[] =>
  Array.from(segmenter.segment(text), ({ segment }) => segment);

const plain = (text: string): readonly DiffPart[] =>
  text === "" ? [] : [{ text, isMarked: false, offset: 0 }];

const joinParts = (
  parts: readonly Omit<DiffPart, "offset">[],
): readonly DiffPart[] => {
  const joined: DiffPart[] = [];
  let offset = 0;

  for (const { text, isMarked } of parts) {
    const last = joined.at(-1);

    if (last?.isMarked === isMarked) {
      joined.splice(-1, 1, { ...last, text: last.text + text });
    } else {
      joined.push({ text, isMarked, offset });
    }

    offset += text.length;
  }

  return joined;
};

/** 対にした行を文字で比べ、違う文字に色を付ける部分へ分ける。 */
export const markChanges = ({
  before,
  after,
}: LinePair): Record<keyof LinePair, readonly DiffPart[]> => {
  const left = toCharacters(before);
  const right = toCharacters(after);
  const runs = diffArrays(left, right, { maxEditLength: MAX_EDITS });

  const shared = (runs ?? [])
    .filter(({ added, removed }) => !added && !removed)
    .reduce((count, { value }) => count + value.length, 0);

  if (
    runs === undefined ||
    (shared * 2) / (left.length + right.length) < MIN_SIMILARITY
  ) {
    return { before: plain(before), after: plain(after) };
  }

  const partsOf = (other: "added" | "removed"): readonly DiffPart[] => {
    const own = runs.filter((run) => !run[other]);

    const isChanged = (index: number): boolean =>
      own[index]?.added === true || own[index]?.removed === true;

    return joinParts(
      own.map((run, index) => ({
        text: run.value.join(""),
        isMarked:
          isChanged(index) ||
          (run.value.length === 1 &&
            isChanged(index - 1) &&
            isChanged(index + 1)), // 変えた所に挟まれた1文字で、色を途切れさせない
      })),
    );
  };

  return { before: partsOf("added"), after: partsOf("removed") };
};
