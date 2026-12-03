import type { SyntaxNode } from "@lezer/common";
import { describe, expect, test } from "bun:test";

import { createMarkdownParser } from "../../create-markdown-parser";
import { markdownSyntax } from "../markdown-syntax";

/** 行の番号を持つ位置。 */
type LinePoint = {
  /** 行の番号。 */
  readonly line: number;
};

/** 公開サイトと同じ解析器の構文木の、一番外側のノード。 */
type PublishedBlock = {
  /** ノードの名前。 */
  readonly type: string;
  /** 本文の中の位置。 */
  readonly position?:
    | {
        /** 始まり。 */
        readonly start: LinePoint;
      }
    | undefined;
};

const KNOWN = "image";
const published = createMarkdownParser({ directives: [{ name: KNOWN }] });

const lineAt = (source: string, offset: number): number =>
  source.slice(0, offset).split("\n").length;

const siblingsFrom = (node: SyntaxNode | null): SyntaxNode[] =>
  node === null ? [] : [node, ...siblingsFrom(node.nextSibling)];

const textOf = (node: SyntaxNode | null, source: string): string =>
  node === null ? "" : source.slice(node.from, node.to);

const editorKind = (node: SyntaxNode, source: string): string =>
  node.name === "LeafDirective" &&
  textOf(node.getChild("DirectiveName"), source) === KNOWN
    ? "leafDirective"
    : "paragraph";

const readByEditor = (source: string): string[] =>
  siblingsFrom(markdownSyntax.parse(source).topNode.firstChild).map(
    (node) =>
      `${editorKind(node, source)}@${String(lineAt(source, node.from))}`,
  );

const readByPublished = (source: string): string[] =>
  published
    .parse(source)
    .tree.children.map(
      ({ position, type }: PublishedBlock) =>
        `${type}@${String(position?.start.line)}`,
    );

const namesIn = (source: string): string[] => {
  const names: string[] = [];

  markdownSyntax.parse(source).iterate({
    enter: ({ from, name, to }) => {
      names.push(`${name}:${source.slice(from, to)}`);
    },
  });

  return names;
};

describe("公開サイトと同じ解析器との、directive の書き方の見比べ", () => {
  for (const source of [
    "::image",
    "::image{#a}",
    "::image[説明]{#a}",
    "::image[]{}",
    "::image{#a}  ",
    "::image{#a}\t",
    "::image{#a} 後ろ",
    "前 ::image{#a}",
    ":image{#a}",
    ":::image{#a}",
    "本文\n:: image",
    "本文\n::my-image",
    "本文\n::a_b",
    "本文\n::a--b",
    "本文\n::image-",
    "本文\n::image_",
    "本文\n::_x",
    "本文\n::-x",
    "本文\n::画像{#a}",
    "本文\n::1abc{#a}",
    "本文\n::🎉",
    "本文\n::★",
    "本文\n::a.b",
    "本文\n::a:b",
    "本文\n::a　b",
    "::image[a [b] c]{#a}",
    "::image[a ] c]{#a}",
    "::image[a [b]{#a}",
    String.raw`::image[a\]b]{#a}`,
    String.raw`::image[a\[b]{#a}`,
    String.raw`::image[a\\]{#a}`,
    "::image[a{b]{#a}",
    "::image[a][b]",
    "::image{#a}[b]",
    `::image[${"[".repeat(32)}${"]".repeat(32)}]`,
    `::image[${"[".repeat(33)}${"]".repeat(33)}]`,
    `::image{#a .b c=d e="f g" h='i'}`,
    "::image{ #a }",
    "::image{#a\t.b}",
    "::image{#a#b.c}",
    "::image{#}",
    "::image{.}",
    "::image{#.a}",
    `::image{#a"}`,
    "::image{#a=b}",
    "::image{#注　釈}",
    "::image{a}",
    "::image{a b}",
    "::image{-a}",
    "::image{!a}",
    "::image{=a}",
    "::image{a.b:c-d_e=1}",
    "::image{🎉=1}",
    "::image{★=1}",
    "::image{a　b}",
    "::image{a=}",
    "::image{a= b}",
    "::image{a =b}",
    "::image{a=b=c}",
    "::image{a=b#c}",
    "::image{a=<b}",
    `::image{a=b"c}`,
    "::image{title=あ　い}",
    `::image{a=""}`,
    `::image{a="b" c}`,
    `::image{a="b"c}`,
    `::image{a="}"}`,
    `::image{a='b"c'}`,
    `::image{a="b}`,
    "::image{a=b}{c=d}",
    "::image{#a",
  ]) {
    test(`${JSON.stringify(source)} を、同じブロックとして読むこと`, () => {
      expect(readByEditor(source)).toEqual(readByPublished(source));
    });
  }
});

describe("directive の構文木", () => {
  test("leaf の directive の、記号・名前・`[ ]`・`{ }` を、分けて読むこと", () => {
    expect(namesIn("::image[説明 **強調**]{#a .b}").slice(1)).toEqual([
      "LeafDirective:::image[説明 **強調**]{#a .b}",
      "DirectiveMark:::",
      "DirectiveName:image",
      "DirectiveLabel:[説明 **強調**]",
      "StrongEmphasis:**強調**",
      "EmphasisMark:**",
      "EmphasisMark:**",
      "DirectiveAttributes:{#a .b}",
    ]);
  });

  test("引用の記号と、後ろの空白を、directive に含めないこと", () => {
    expect(namesIn("> ::image{#a}  ").slice(3)).toEqual([
      "LeafDirective:::image{#a}",
      "DirectiveMark:::",
      "DirectiveName:image",
      "DirectiveAttributes:{#a}",
    ]);
  });

  test("container の directive を開く行と閉じる行を、それぞれ1つのブロックとして読むこと", () => {
    expect(namesIn(":::note[題]{.x}\n中身\n:::").slice(1)).toEqual([
      "DirectiveFence::::note[題]{.x}",
      "DirectiveMark::::",
      "DirectiveName:note",
      "DirectiveLabel:[題]",
      "DirectiveAttributes:{.x}",
      "Paragraph:中身",
      "DirectiveFence::::",
      "DirectiveMark::::",
    ]);
  });
});
