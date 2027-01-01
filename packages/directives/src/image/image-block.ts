import { IMAGE_DIRECTIVE } from "./image-directive";

const BACKSLASH = "\\";

/** 対応する相手が無く、directive の `[ ]` を途中で閉じたり開いたりする角括弧の位置を集める。 */
const unbalancedBrackets = (chars: readonly string[]) => {
  const open: number[] = [];
  const unmatched = new Set<number>();
  let isEscaped = false;

  for (const [index, char] of chars.entries()) {
    if (isEscaped) {
      isEscaped = false;
    } else if (char === BACKSLASH) {
      isEscaped = true;
    } else if (char === "[") {
      open.push(index);
    } else if (char === "]" && open.pop() === undefined) {
      unmatched.add(index);
    }
  }

  return {
    unmatched: new Set([...unmatched, ...open]),
    endsEscaping: isEscaped,
  };
};

const toLabel = (caption: string): string => {
  const chars = caption
    .replaceAll(/\s*[\r\n]+\s*/gv, " ")
    .trim()
    .split(""); // 角括弧と backslash しか見ないので、UTF-16 コード単位で分ける

  const { unmatched, endsEscaping } = unbalancedBrackets(chars);

  const label = chars
    .map((char, index) => (unmatched.has(index) ? BACKSLASH + char : char))
    .join("");

  return endsEscaping ? label + BACKSLASH : label;
};

/** 画像の ID と、入力したキャプションから、本文に差し込む画像の directive を作る。 */
export const imageBlock = (id: string, caption: string): string => {
  const label = toLabel(caption);

  return label === ""
    ? `::${IMAGE_DIRECTIVE}{#${id}}`
    : `::${IMAGE_DIRECTIVE}[${label}]{#${id}}`;
};
