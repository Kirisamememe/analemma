import { describe, expect, test } from "bun:test";

import type { DirectiveSyntax } from "../../directives/directive-definition";
import { UNKNOWN_DIRECTIVE } from "../../markdown-issue";
import type { DirectiveUse } from "../../syntax/directives";
import { readSyntax } from "../read-syntax";
import { revertInvalidDirectives } from "../revert-invalid-directives";

const MISSING_ID = "missing-id";

const image: DirectiveSyntax = {
  name: "image",
  check: ({ attributes }) =>
    attributes["id"] === undefined
      ? [{ code: MISSING_ID, values: { attribute: "id" } }]
      : [],
};

const revert = (
  source: string,
  directives: readonly DirectiveSyntax[] = [image],
): ReturnType<typeof revertInvalidDirectives> =>
  revertInvalidDirectives({
    source,
    tree: readSyntax(source),
    definitions: new Map(
      directives.map((definition) => [definition.name, definition]),
    ),
  });

const outlineOf = (source: string): string[] =>
  revert(source).tree.children.map((node) => {
    const [first] = "children" in node ? node.children : [];

    return node.type === "paragraph" && first?.type === "text"
      ? first.value
      : node.type;
  });

describe("定義にある directive", () => {
  test("誤りにせず、構文木に残すこと", () => {
    const { issues, tree } = revert("前\n\n::image[説明]{#a}\n\n後");

    expect(issues).toEqual([]);
    expect(tree.children.map((node) => node.type)).toEqual([
      "paragraph",
      "leafDirective",
      "paragraph",
    ]);
  });

  test("定義の検査に、名前と属性を渡すこと", () => {
    const uses: DirectiveUse[] = [];

    revert("::image{#a wide key=値}", [
      {
        name: "image",
        check: (use) => {
          uses.push(use);

          return [];
        },
      },
    ]);

    expect(uses).toEqual([
      { name: "image", attributes: { id: "a", wide: "", key: "値" } },
    ]);
  });

  test("検査が返した誤りを、directive の位置で返すこと", () => {
    const source = "前\n\n::image{.wide}\n\n後";
    const { issues } = revert(source);

    expect(issues).toEqual([
      { code: MISSING_ID, start: 3, end: 17, values: { attribute: "id" } },
    ]);
    expect(source.slice(3, 17)).toBe("::image{.wide}");
  });

  test("構文に誤りのある directive を、書いた文字に戻すこと", () => {
    expect(outlineOf("前\n\n::image[**説明**]\n\n後")).toEqual([
      "前",
      "::image[**説明**]",
      "後",
    ]);
  });
});

describe("定義に無い leaf の directive", () => {
  test("誤りにし、名前と位置を返すこと", () => {
    const source = '::youtube{id="abc"}';

    expect(revert(source).issues).toEqual([
      {
        code: UNKNOWN_DIRECTIVE,
        start: 0,
        end: source.length,
        values: { name: "youtube" },
      },
    ]);
  });

  test("書いた文字に戻すこと", () => {
    expect(outlineOf("::youtube[**動画**]{#abc}")).toEqual([
      "::youtube[**動画**]{#abc}",
    ]);
  });

  test("先頭に BOM があっても、位置と、戻した文字がずれないこと", () => {
    const source = "\uFEFF::video{#v}\n\n:::note\n中\n:::";
    const { issues } = revert(source);

    expect(issues.map(({ end, start }) => source.slice(start, end))).toEqual([
      "::video{#v}",
      ":::note",
    ]);
    expect(outlineOf(source)).toEqual(["::video{#v}", ":::note", "中", ":::"]);
  });

  test.each([
    ["引用", "> ::video{#v}"],
    ["箇条書き", "- 一つ目\n\n  ::video{#v}"],
    ["脚注の定義", "本文[^1]\n\n[^1]: 脚注\n\n    ::video{#v}"],
  ])("%sの中でも、誤りにすること", (_place, source) => {
    const { issues } = revert(source);

    expect(issues.map(({ code }) => code)).toEqual([UNKNOWN_DIRECTIVE]);
    expect(issues.map(({ end, start }) => source.slice(start, end))).toEqual([
      "::video{#v}",
    ]);
  });
});

describe("container の directive", () => {
  test("最初の行を誤りにし、名前を返すこと", () => {
    const source = "前\n\n:::note[見出し]{.x}\n本文\n:::";
    const { issues } = revert(source);

    expect(issues).toEqual([
      { code: UNKNOWN_DIRECTIVE, start: 3, end: 19, values: { name: "note" } },
    ]);
    expect(source.slice(3, 19)).toBe(":::note[見出し]{.x}");
  });

  test("最初の行と閉じる行を書いた文字に戻し、中身は読んだまま残すこと", () => {
    expect(outlineOf(":::note\n本文\n\n::image{#a}\n:::\n\n後")).toEqual([
      ":::note",
      "本文",
      "leafDirective",
      ":::",
      "後",
    ]);
  });

  test("閉じていなければ、閉じる行を足さないこと", () => {
    expect(outlineOf(":::note\n閉じない :::")).toEqual([
      ":::note",
      "閉じない :::",
    ]);
  });

  test("中身が無くても、最初の行と閉じる行を戻すこと", () => {
    expect(outlineOf(":::note\n:::")).toEqual([":::note", ":::"]);
  });

  test("入れ子の container を、それぞれ誤りにすること", () => {
    const source = "::::outer\n:::inner\n中\n:::\n::::";

    expect(revert(source).issues.map(({ values }) => values)).toEqual([
      { name: "outer" },
      { name: "inner" },
    ]);
    expect(outlineOf(source)).toEqual([
      "::::outer",
      ":::inner",
      "中",
      ":::",
      "::::",
    ]);
  });

  test("戻した行の位置が、本文の文字列の中の行を指すこと", () => {
    const source = "> :::note\n> 引用の中\n> :::";
    const [quote] = revert(source).tree.children;

    expect(
      quote?.type === "blockquote"
        ? quote.children.map(({ position }) =>
            source.slice(position?.start.offset, position?.end.offset),
          )
        : [],
    ).toEqual([":::note", "引用の中", ":::"]);
  });
});
