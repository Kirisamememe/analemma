import type { SyntaxNode } from "@lezer/common";
import { describe, expect, test } from "bun:test";

import { createMarkdownParser } from "../../create-markdown";
import { QUOTE_BLOCK } from "../blocks/block-quote";
import { markdownSyntax } from "../markdown-syntax";

/** 行の番号を持つ位置。 */
type LinePoint = {
  /** 行の番号。 */
  readonly line: number;
};

/** 公開サイトと同じ解析器の構文木のノードのうち、見比べに使うもの。 */
type PublishedNode = {
  /** ノードの名前。 */
  readonly type: string;
  /** 本文の中の位置。 */
  readonly position?:
    | {
        /** 始まり。 */
        readonly start: LinePoint;
        /** 終わり。 */
        readonly end: LinePoint;
      }
    | undefined;
  /** 子のノード。 */
  readonly children?: readonly PublishedNode[] | undefined;
};

/** 見比べるブロック。 */
type Block = {
  /** 2つの解析器で共通の、ブロックの名前。 */
  readonly kind: string;
  /** 始まりの行の番号。 */
  readonly first: number | undefined;
  /** 終わりの行の番号。 */
  readonly last: number | undefined;
  /** 中のブロックを、文字列にしたもの。 */
  readonly inner: readonly string[];
};

const KNOWN_DIRECTIVE = "image";

const published = createMarkdownParser({
  directives: [{ name: KNOWN_DIRECTIVE }],
});

const EDITOR_KINDS: Readonly<Record<string, string>> = {
  Paragraph: "paragraph",
  Task: "paragraph",
  ATXHeading1: "heading",
  ATXHeading2: "heading",
  ATXHeading3: "heading",
  ATXHeading4: "heading",
  ATXHeading5: "heading",
  ATXHeading6: "heading",
  SetextHeading1: "heading",
  SetextHeading2: "heading",
  [QUOTE_BLOCK]: "blockquote",
  BulletList: "list",
  OrderedList: "list",
  ListItem: "item",
  FencedCode: "code",
  CodeBlock: "code",
  HTMLBlock: "html",
  CommentBlock: "html",
  ProcessingInstructionBlock: "html",
  HorizontalRule: "rule",
  LinkReference: "definition",
  Table: "table",
  FootnoteDefinition: "footnote",
  DirectiveFence: "paragraph",
};

const PUBLISHED_KINDS: Readonly<Record<string, string>> = {
  listItem: "item",
  thematicBreak: "rule",
  footnoteDefinition: "footnote",
};

const CONTAINERS = new Set(["blockquote", "list", "item", "footnote"]);

const lineAt = (source: string, offset: number): number =>
  source.slice(0, offset).split("\n").length;

const outlineOf = ({ first, inner, kind, last }: Block): string =>
  CONTAINERS.has(kind)
    ? `${kind}@${String(first)}[${inner.join(" ")}]`
    : `${kind}@${String(first)}-${String(last)}`;

const siblingsFrom = (node: SyntaxNode | null): SyntaxNode[] =>
  node === null ? [] : [node, ...siblingsFrom(node.nextSibling)];

const leafDirectiveKind = (node: SyntaxNode, source: string): string => {
  const name = node.getChild("DirectiveName");

  return name !== null && source.slice(name.from, name.to) === KNOWN_DIRECTIVE
    ? "leafDirective"
    : "paragraph";
};

const editorOutline = (node: SyntaxNode, source: string): string[] => {
  const kind =
    node.name === "LeafDirective"
      ? leafDirectiveKind(node, source)
      : EDITOR_KINDS[node.name];

  if (kind === undefined) {
    return [];
  }

  const end = source[node.to - 1] === "\n" ? node.to - 1 : node.to;

  return [
    outlineOf({
      kind,
      first: lineAt(source, node.from),
      last: lineAt(source, Math.max(node.from, end)),
      inner: siblingsFrom(node.firstChild).flatMap((child) =>
        editorOutline(child, source),
      ),
    }),
  ];
};

const publishedOutline = ({
  children = [],
  position,
  type,
}: PublishedNode): string =>
  outlineOf({
    kind: PUBLISHED_KINDS[type] ?? type,
    first: position?.start.line,
    last: position?.end.line,
    inner: children.map((child) => publishedOutline(child)),
  });

const readByEditor = (source: string): string[] =>
  siblingsFrom(markdownSyntax.parse(source).topNode.firstChild).flatMap(
    (node) => editorOutline(node, source),
  );

const readByPublished = (source: string): string[] =>
  published.parse(source).tree.children.map((node) => publishedOutline(node));

const TABLE = "| a | b |\n| --- | --- |\n| 1 | 2 |";

const namesIn = (source: string): string[] => {
  const names: string[] = [];

  markdownSyntax.parse(source).iterate({
    enter: ({ name }) => {
      names.push(name);
    },
  });

  return names;
};

const textsOf = (source: string, wanted: string): string[] => {
  const texts: string[] = [];

  markdownSyntax.parse(source).iterate({
    enter: ({ from, name, to }) => {
      if (name === wanted) {
        texts.push(source.slice(from, to));
      }
    },
  });

  return texts;
};

describe("公開サイトと同じ解析器との見比べ", () => {
  for (const [label, source] of [
    ["見出しと段落", "# 見出し\n\n本文の段落。\n続きの行。\n\n## 次\n本文"],
    ["下線で書いた見出し", "見出し\n===\n\n次\n---\n本文"],
    ["箇条書き", "- 一つ目\n- 二つ目\n  - 入れ子\n\n- 空行の後"],
    ["番号つきの箇条書き", "1. 一\n2. 二\n\n3. 三"],
    ["段落に続く、1 でない番号", "本文\n7. 七から\n8. 八"],
    ["段落に続く、1 からの番号", "本文\n1. 一から"],
    [
      "入れ子の後で再開する番号つきの箇条書き",
      "- a\n  - b\n2. c\n\n       \tq",
    ],
    ["引用の外で再開する番号つきの箇条書き", "> a\n2) b"],
    ["括弧つきの番号", "1) 一\n2) 二"],
    ["タスクリスト", "- [x] 済\n- [ ] 未"],
    ["深い入れ子の箇条書き", "- a\n  - b\n    - c\n      - d\n\n      段落"],
    ["見出しの直後の箇条書き", "# 見出し\n- a\n- b\n続きの行"],
    ["引用", "> 引用\n続きの行\n\n> > 入れ子"],
    [
      "引用の記号の直後にタブ文字がある箇条書き",
      ">\t- a\n>\t  ~~~\n>\t  x\n>\t  ~~~\n>\t- b",
    ],
    [
      "引用の記号の直後のタブ文字と空白が混ざる箇条書き",
      ">   - a\n>\t  - b\n>     - c",
    ],
    ["引用の記号の直後のタブ文字で字下げしたコード", ">\t  x\n>\t  y"],
    ["引用の中の箇条書きとコード", "> - a\n>   b\n>\n> ```\n> code\n> ```"],
    ["フェンスのコード", "```ts\nconst a = 1;\n```\n\n~~~\ntilde\n~~~"],
    ["閉じていないフェンス", "```\ncode\n\n本文に見える行"],
    ["字下げのコード", "本文\n\n    code\n    code2\n\n本文"],
    ["タブの字下げ", "- a\n\n\tb\n\n\tc"],
    [
      "箇条書きの中のコードと表",
      "- a\n\n  ```\n  code\n  ```\n\n  | x | y |\n  | - | - |\n  | 1 | 2 |",
    ],
    ["表", "| a | b |\n| --- | :-: |\n| 1 | 2 |\n\n後ろ"],
    ["表に続く行", "| a | b |\n| --- | --- |\n| 1 | 2 |\n続きの行"],
    ["区切りの行が無い、表に似た行", "| a | b |\n| 1 | 2 |"],
    ["セルの中の縦線", "| a | b |\n| --- | --- |\n| `x|y` | \\| |"],
    ["水平線", "本文\n\n---\n\n***\n\n___"],
    ["HTML のブロック", '<div class="x">\n中身\n</div>\n\n本文'],
    ["HTML のコメント", "前\n\n<!-- more -->\n\n後"],
    ["行の初めのインラインの HTML", "<span>文字</span>で始まる段落"],
    [
      "空行を挟む HTML",
      "<details>\n<summary>題</summary>\n\n中身\n\n</details>",
    ],
    ["引用の中の HTML", "> <div>\n> 中\n> </div>\n\n後"],
    [
      "参照リンクの定義",
      '[a]: https://example.com "題"\n[b]: <https://example.com/b>\n\n本文 [a] と [b]',
    ],
    ["行き先を次の行に書いた参照リンクの定義", "[a]: \n本文"],
    ["frontmatter", "---\ntitle: 夏\n---\n\n本文"],
    ["先頭と末尾に空行がある本文", "\n\n本文\n\n\n"],
    [
      "URL と和文",
      "詳細は https://example.com/a を参照。\n\nwww.example.com も。",
    ],
    ["数式に似たブロック", "$$\na^2\n$$"],
    ["表の直後の水平線", `${TABLE}\n---`],
    ["表の直後の、記号だけの箇条書き", `${TABLE}\n-`],
    ["表の直後の箇条書き", `${TABLE}\n- 項`],
    ["表の直後の見出し", `${TABLE}\n# 見出し`],
    ["表の直後の引用", `${TABLE}\n> 引用`],
    ["表の直後の、縦線の無い行", `${TABLE}\n文字`],
    ["表の直後のフェンスのコード", `${TABLE}\n\`\`\`\ncode\n\`\`\``],
    ["中身の行が無い表の直後の水平線", "| a | b |\n| --- | --- |\n---"],
    [
      "引用の中の表の直後の水平線",
      "> | a | b |\n> | --- | --- |\n> | 1 | 2 |\n> ---",
    ],
    ["縦線のある段落の下線", "a | b\n---"],
    ["先頭に BOM がある見出し", "\uFEFF# 見出し\n\n本文"],
    ["先頭に BOM がある箇条書き", "\uFEFF- a\n- b"],
    ["先頭に BOM がある段落", "\uFEFF本文"],
    ["BOM だけの本文", "\uFEFF"],
    ["脚注", "本文[^1]\n\n[^1]: 脚注。\n\n    続きの段落。\n\n後"],
    ["脚注の後ろの、字下げの無い段落", "[^1]: 脚注。\n\n後"],
    ["続きの行がある脚注", "[^1]: 一行目\n続きの行\n\n後"],
    [
      "脚注の中の箇条書きとコード",
      "[^1]: 脚注\n\n    - a\n    - b\n\n    ```\n    code\n    ```\n\n後",
    ],
    ["段落に続く脚注の定義", "本文[^1]\n[^1]: 脚注"],
    ["引用の中の脚注の定義", "> [^1]: 脚注\n>\n>     続き\n\n後"],
    ["2つ続く脚注の定義", "[^1]: 一\n[^2]: 二\n\n後"],
    ["名前が日本語の脚注", "本文[^注]\n\n[^注]: 中身"],
    ["4つ字下げした、脚注に似た行", "本文\n\n    [^1]: これはコード"],
    ["中身が URL の脚注", "[^1]: https://example.com\n\n後"],
    ["中身の無い脚注の定義", "[^1]:\n\n後"],
    ["空行が2つ続く脚注", "[^1]: 一\n\n\n    二\n\n後"],
    ["箇条書きの中の脚注の定義", "- 項目\n\n  [^1]: 脚注\n\n      続き"],
    ["名前に空白がある、脚注に似た行", "[^a b]: 中身"],
    ["3つ字下げした脚注の定義", "   [^1]: 脚注\n\n       続き"],
    ["`[^1]:` の後ろに空白が4つある脚注", "[^1]:    出典\n\n後"],
    ["`[^1]:` の後ろがタブの脚注", "[^1]:\t出典\n\n後"],
    ["`[^1]:` の後ろに空白が無い脚注", "[^1]:出典"],
    ["`[^1]:` の後ろの5つの空白の後に、箇条書きが続く脚注", "[^1]:     - a"],
    [
      "脚注の最初の行から始まる、入れ子の箇条書き",
      "[^1]: - 第一の資料\n      - 補足資料",
    ],
    [
      "脚注の最初の行から始まる箇条書きと、空行の後の続き",
      "[^1]: - a\n\n      続き\n\n    外",
    ],
    ["脚注の最初の行から始まる引用", "[^1]: > 引用\n    > 続き\n\n後"],
    ["最初の行が見出しの脚注", "[^1]: # 見出し\n\n後"],
    [
      "脚注の最初の行から始まるフェンスのコード",
      "[^1]: ```\n    code\n    ```\n\n後",
    ],
    [
      "脚注の最初の行から始まる表",
      "[^1]: | a | b |\n    | - | - |\n    | 1 | 2 |\n\n後",
    ],
    ["脚注の定義の中の、脚注の定義", "[^1]: [^2]: 入れ子\n\n後"],
    ["4つ字下げした行が続く脚注", "[^1]: 一行目\n    続き\n\n後"],
    ["4つ字下げした脚注の定義が続く脚注", "[^1]: 一\n    [^2]: 二"],
    ["空行の後が、2つの字下げの脚注", "[^1]: 一\n\n  二"],
    ["空行の後が、タブの字下げの脚注", "[^1]: 一\n\n\t二"],
    ["空行の後が、8つの字下げの脚注", "[^1]: 一\n\n        コード"],
    ["中身を次の行から書いた脚注", "[^1]:\n    中身\n\n後"],
    ["引用の次の行に書いた脚注の定義", "> 引用\n[^1]: 脚注"],
    ["箇条書きの次の行に書いた脚注の定義", "- 項目\n[^1]: 脚注"],
    ["脚注の定義の次の行の見出し", "[^1]: 脚注\n# 見出し"],
    ["脚注の定義の次の行の水平線", "[^1]: 脚注\n---"],
    ["脚注の中の、下線で書いた見出し", "[^1]: 題\n    ===\n\n後"],
    ["表の次の行に書いた脚注の定義", `${TABLE}\n[^1]: 脚注`],
    ["HTML のブロックの中の、脚注に似た行", "<div>\n[^1]: 脚注\n</div>"],
    ["字下げのコードの次の行に書いた脚注の定義", "    code\n[^1]: 脚注"],
    ["名前に、エスケープした角括弧がある脚注", "[^a\\]b]: 中身\n\n後"],
    ["名前に全角の空白がある脚注", "[^注\u3000釈]: 中身"],
    ["名前に `[` がある、脚注に似た行", "[^a[b]: 中身"],
    ["名前がバックスラッシュで終わる、脚注に似た行", "[^a\\]: 中身"],
    ["画像の directive", "前\n\n::image[説明 **強調**]{#a}\n\n後"],
    ["段落に続く directive", "本文\n::image{#a}\n続き"],
    ["2つ続く directive", "::image{#a}\n::image{#b}"],
    ["知らない名前の directive", "本文\n::video{#v}\n続き"],
    ["3つ字下げした directive", "   ::image{#a}"],
    ["4つ字下げした、directive に似た行", "    ::image{#a}"],
    ["引用の中の directive", "> ::image{#a}"],
    ["箇条書きの中の directive", "- ::image{#a}\n- a\n  ::image{#b}"],
    ["箇条書きの次の行の directive", "- a\n::image{#a}"],
    ["脚注の定義の中の directive", "[^1]: ::image{#a}"],
    ["表の次の行の directive", `${TABLE}\n::image{#a}`],
    ["directive の次の行の水平線", "::image{#a}\n---"],
    ["引用の次の行の directive", "> 本文\n::image{#a}"],
    ["HTML のブロックの中の、directive に似た行", "<div>\n::image{#a}\n</div>"],
    ["フェンスのコードの中の、directive に似た行", "```\n::image{#a}\n```"],
    ["container の directive", ":::note\n中身\n:::\n\n後"],
    ["閉じていない container の directive", ":::note\n中身"],
    ["段落に続く container の directive", "本文\n:::note\n中身\n:::\n後"],
    ["container の directive の中の箇条書き", ":::note\n- a\n- b\n:::"],
    ["入れ子の container の directive", ":::note\n:::inner\nx\n:::\n:::"],
    ["コロンが多い閉じる行", ":::note\n中身\n::::::"],
    [
      "箇条書きの中の container の directive",
      "- 項目\n\n  :::note\n  中\n  :::",
    ],
    [
      "`[ ]` と `{ }` がある container の directive",
      ":::note[題]{.x}\n中身\n:::",
    ],
    ["container の directive の中の字下げのコード", ":::note\n    code\n:::"],
    ["開く行の次の行の水平線", ":::note\n---"],
    ["閉じる行の次の行の水平線", ":::note\n中\n:::\n---"],
    ["4つ字下げした閉じる行", ":::note\n中\n    :::"],
    ["後ろに文字がある閉じる行", ":::note\n中身\n::: 後"],
    ["後ろに文字がある開く行", ":::note 後ろ\n中身"],
    ["引用の中の container の directive", "> :::note\n> 中\n> :::"],
  ] as const) {
    test(`「${label}」を、同じブロックとして読むこと`, () => {
      expect(readByEditor(source)).toEqual(readByPublished(source));
    });
  }
});

describe("公開サイトと同じ解析器と違う読み方", () => {
  test("表の直後の `=` だけの行を、表の行ではなく、段落として読むこと", () => {
    const source = `${TABLE}\n===`;

    expect(readByEditor(source)).toEqual(["table@1-3", "paragraph@4-4"]);
    expect(readByPublished(source)).toEqual(["table@1-4"]);
  });

  test("先頭に BOM があり、最初の行が字下げで始まる本文は、字下げを1つ多く数えること", () => {
    const source = "\uFEFF    first\n    second";

    expect(readByEditor(source)).toEqual(["code@1-1", "code@2-2"]);
    expect(readByPublished(source)).toEqual(["code@1-2"]);
  });

  test("箇条書きの2つ目の段落の初めの `[x]` も、タスクリストの記号として読むこと", () => {
    expect(namesIn("- 書き方\n\n  [x] は完了を表す。")).toContain("Task");
  });

  test("URL の自動リンクを、ドメインの直後の `?` と `#` の手前で終えること", () => {
    expect(
      textsOf("https://example.com?x=1 と https://example.com#intro", "URL"),
    ).toEqual(["https://example.com", "https://example.com"]);
  });

  test("ドットの無いドメインと、ASCII でないドメインの URL を、自動リンクとして読まないこと", () => {
    expect(
      textsOf("http://localhost:3000/a と https://例え.jp/a", "URL"),
    ).toEqual([]);
  });

  test("番号つきの箇条書きの中の、1 でない番号で始まる続きの行を、入れ子の箇条書きとして読むこと", () => {
    const source = "1. a\n   2. b";

    expect(readByEditor(source)).toEqual([
      "list@1[item@1[paragraph@1-1 list@2[item@2[paragraph@2-2]]]]",
    ]);
    expect(readByPublished(source)).toEqual(["list@1[item@1[paragraph@1-2]]"]);
  });

  test("箇条書きの中の、段落の直後の、中身の無い箇条書きの記号を、入れ子の項目として読むこと", () => {
    expect(readByEditor("- a\n  - ")).toEqual([
      "list@1[item@1[paragraph@1-1 list@2[item@2[]]]]",
    ]);
    expect(readByPublished("- a\n  - ")).toEqual([
      "list@1[item@1[heading@1-2]]",
    ]);
    expect(readByEditor("- a\n  * ")).toEqual([
      "list@1[item@1[paragraph@1-1 list@2[item@2[]]]]",
    ]);
    expect(readByPublished("- a\n  * ")).toEqual([
      "list@1[item@1[paragraph@1-2]]",
    ]);
  });

  test("開いている container の directive が無くても、`:::` だけの行を、1つのブロックとして読むこと", () => {
    const source = "本文\n:::";

    expect(readByEditor(source)).toEqual(["paragraph@1-1", "paragraph@2-2"]);
    expect(readByPublished(source)).toEqual(["paragraph@1-2"]);
  });

  test("開く行よりコロンが少ない `:::` だけの行も、1つのブロックとして読むこと", () => {
    const source = "::::note\n:::\nx\n::::";

    expect(readByEditor(source)).toEqual([
      "paragraph@1-1",
      "paragraph@2-2",
      "paragraph@3-3",
      "paragraph@4-4",
    ]);
    expect(readByPublished(source)).toEqual([
      "paragraph@1-1",
      "paragraph@2-3",
      "paragraph@4-4",
    ]);
  });

  test("フェンスのコードの中の `:::` だけの行では、container の directive を閉じないこと", () => {
    const source = ":::note\n```\n:::\n```\n:::";

    expect(readByEditor(source)).toEqual([
      "paragraph@1-1",
      "code@2-4",
      "paragraph@5-5",
    ]);
    expect(readByPublished(source)).toEqual([
      "paragraph@1-1",
      "code@2-3",
      "paragraph@3-3",
      "code@4-5",
    ]);
  });
});

describe("脚注の定義の初めの `[^名前]:`", () => {
  test("字下げと、後ろの空白を含めずに、`[^名前]:` を、1つのノードとして読むこと", () => {
    expect(
      textsOf(
        "   [^1]:    一\n\n[^a\\]b]: 二\n\n> [^注]:\t三",
        "FootnoteLabel",
      ),
    ).toEqual(["[^1]:", "[^a\\]b]:", "[^注]:"]);
  });
});
