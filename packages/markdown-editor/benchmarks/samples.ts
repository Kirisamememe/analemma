/** 見本の本文の作り。 */
export type BodyKind = "blocks" | "mixed" | "prose";

const SENTENCE =
  "これは本文の段落で、**強調**や`code`や[リンク](https://example.com)を含む。";

const PARAGRAPH = SENTENCE.repeat(4);

const LIST = "- 一つ目の項目\n- 二つ目の項目\n  - 入れ子の項目\n- 三つ目の項目";

const QUOTE = "> 引用した文。\n> 続きの行。";

const CODE = "```ts\nconst value = compute(1);\nconsole.log(value);\n```";

const TABLE =
  "| 名前 | 値 | 説明 |\n| --- | :-: | --- |\n| 項目1 | 3 | **説明**の文 |\n| 項目2 | 6 | `code` を含む |";

const SECTIONS: Readonly<Record<BodyKind, (index: number) => string>> = {
  prose: (index) =>
    [`## 節 ${String(index)}`, PARAGRAPH, PARAGRAPH, PARAGRAPH].join("\n\n"),
  mixed: (index) =>
    [
      `## 節 ${String(index)}`,
      PARAGRAPH,
      index % 2 === 0 ? LIST : QUOTE,
      PARAGRAPH,
      index % 3 === 0 ? TABLE : CODE,
    ].join("\n\n"),
  blocks: (index) =>
    [`## 節 ${String(index)}`, LIST, QUOTE, CODE, TABLE, "---"].join("\n\n"),
};

/** 指定の長さ以上になるまで節を足した、見本の本文を作る。 */
export const makeBody = (kind: BodyKind, length: number): string => {
  const section = SECTIONS[kind];
  const count = Math.ceil(length / (section(1).length + 2)) + 1;

  return Array.from({ length: count }, (_, index) => section(index + 1)).join(
    "\n\n",
  );
};
