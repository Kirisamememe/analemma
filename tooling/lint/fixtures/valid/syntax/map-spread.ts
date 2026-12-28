type Line = {
  /** 行の文。 */
  readonly text: string;
};

const linesOf = (text: string): Line[] =>
  text.split("\n").map((line) => ({ text: line }));

/** 文を、行の番号を付けた行に分ける。 */
export const numberLines = (text: string) =>
  linesOf(text).map((line, position) => ({ ...line, position }));
