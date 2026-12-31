/** 色を分ける、JSON の中の1つの部分。 */
export type JsonToken = {
  /** どの部分か(キー・文字列・ほかの値・記号・値の代わりの文言)。 */
  readonly kind: "key" | "text" | "literal" | "mark" | "note";
  /** 文字。 */
  readonly text: string;
};

/** 字下げの深さを持つ、JSON の1行。 */
export type JsonLine = {
  /** 並べた中での位置。 */
  readonly position: number;
  /** 字下げの深さ。 */
  readonly depth: number;
  /** 行の中の部分。 */
  readonly tokens: readonly JsonToken[];
};

/** 値の代わりに、引用符を付けずに書く文言。 */
export class JsonNote {
  /** 書く文言。 */
  readonly text: string;

  constructor(text: string) {
    this.text = text;
  }
}

type JsonLeaf = string | number | boolean | null | JsonNote;

type JsonBranch =
  | readonly JsonNode[]
  | {
      /** キーごとの値。 */
      readonly [key: string]: JsonNode;
    };

/** 行に分けられる値。 */
export type JsonNode = JsonLeaf | JsonBranch;

type Place = {
  /** 字下げの深さ。 */
  readonly depth: number;
  /** 値の前に置く、キーの部分。 */
  readonly lead: readonly JsonToken[];
  /** 値の後に置く区切り。 */
  readonly separator: "" | ",";
};

type Written = Omit<JsonLine, "position">;

const mark = (text: string): JsonToken => ({ kind: "mark", text });

const isLeaf = (value: JsonNode): value is JsonLeaf =>
  value === null || typeof value !== "object" || value instanceof JsonNote;

const toLeafToken = (value: JsonLeaf): JsonToken => {
  if (value instanceof JsonNote) return { kind: "note", text: value.text };

  return {
    kind: typeof value === "string" ? "text" : "literal",
    text: JSON.stringify(value),
  };
};

const entriesOf = (value: JsonBranch): readonly [string, JsonNode][] =>
  Object.entries(value);

const write = (
  value: JsonNode,
  { depth, lead, separator }: Place,
): Written[] => {
  if (isLeaf(value)) {
    return [{ depth, tokens: [...lead, toLeafToken(value), mark(separator)] }];
  }

  const isList = Array.isArray(value);
  const [open, close] = isList ? ["[", "]"] : ["{", "}"];
  const entries = entriesOf(value);

  if (entries.length === 0) {
    return [{ depth, tokens: [...lead, mark(open + close + separator)] }];
  }

  return [
    { depth, tokens: [...lead, mark(open)] },
    ...entries.flatMap(([key, child], index) =>
      write(child, {
        depth: depth + 1,
        lead: isList
          ? []
          : [{ kind: "key", text: JSON.stringify(key) }, mark(": ")],
        separator: index === entries.length - 1 ? "" : ",",
      }),
    ),
    { depth, tokens: [mark(close + separator)] },
  ];
};

/** 値を、字下げした JSON の行に分ける。 */
export const toJsonLines = (value: JsonNode): readonly JsonLine[] =>
  write(value, { depth: 0, lead: [], separator: "" }).map((line, position) => ({
    ...line,
    position,
  }));
