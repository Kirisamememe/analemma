import { describe, expect, test } from "bun:test";

import { readSyntax } from "../../read-syntax";

describe("箇条書きの段落", () => {
  test("項目の途中のタスクは、チェックボックスをその段落に置くこと", () => {
    const [list] = readSyntax("- 手順\n\n  [x] **完了**").children;

    expect(list).toMatchObject({
      type: "list",
      children: [
        {
          checked: null,
          children: [
            { type: "paragraph", children: [{ value: "手順" }] },
            {
              type: "paragraph",
              children: [
                {
                  data: {
                    hName: "input",
                    hProperties: {
                      type: "checkbox",
                      disabled: true,
                      checked: true,
                    },
                  },
                },
                { type: "text", value: " " },
                { type: "strong", children: [{ value: "完了" }] },
              ],
            },
          ],
        },
      ],
    });
  });

  test("項目の間だけに空行があるとき、リストの `spread` だけを true にすること", () => {
    const [list] = readSyntax("- 一\n\n- 二").children;
    expect(list).toMatchObject({
      type: "list",
      spread: true,
      children: [{ spread: false }, { spread: false }],
    });
  });
});

describe("フェンスで囲んだコード", () => {
  for (const { source, value } of [
    { source: "  ~~~make\n\t一\n    二\n\n  ~~~", value: "  一\n  二\n" },
    { source: "~~~\n\n~~~", value: "" },
    { source: "~~~\n\n\n~~~", value: "\n" },
    { source: "~~~\n\t一\n", value: "\t一" },
  ]) {
    test(`フェンス内の文字列が ${JSON.stringify(value)} になること`, () => {
      expect(readSyntax(source).children[0]).toMatchObject({
        type: "code",
        value,
      });
    });
  }

  for (const prefix of ["", "\uFEFF"]) {
    test(`BOM が${prefix === "" ? "無い" : "ある"}行でも、箇条書きのタブの後のフェンスの字下げを同じ桁で読むこと`, () => {
      const source = `${prefix}-\t~~~\n    q\n    \uFEFF\t値\n    ~~~`;
      const [list] = readSyntax(source).children;

      const code =
        list?.type === "list" ? list.children[0]?.children[0] : undefined;

      expect(code).toMatchObject({ type: "code", value: "q\n\uFEFF\t値" });
      expect(code?.position?.start.offset).toBe(source.indexOf("~~~"));
      expect(code?.position?.end.offset).toBe(source.length);
    });
  }

  test("先頭の BOM は、引用のタブの残りで決まるフェンスの字下げに数えないこと", () => {
    const source = "\uFEFF>\t~~~\n>\t値\n>\t~~~";
    expect(readSyntax(source).children[0]).toMatchObject({
      type: "blockquote",
      children: [{ type: "code", value: "値" }],
    });
  });

  test("引用の中でも、項目の字下げに使ったタブの残りと、コードに書いたタブを残すこと", () => {
    const source = "> -   ~~~\n>   \t\t一\n>     二\n>     ~~~";
    expect(readSyntax(source).children[0]).toMatchObject({
      type: "blockquote",
      children: [
        {
          type: "list",
          children: [{ children: [{ type: "code", value: "  \t一\n二" }] }],
        },
      ],
    });
  });

  test("脚注の最初の行では、ラベルの幅をフェンスの字下げに数えないこと", () => {
    const source = "[^a]:    ~~~\n    \t一\n    ~~~";
    expect(readSyntax(source).children[0]).toMatchObject({
      type: "footnoteDefinition",
      children: [{ type: "code", value: "\t一" }],
    });
  });
});

test("空のセルを保ち、左右と中央の列に揃えること", () => {
  expect(
    readSyntax("| a || b |\n| :-- | :-: | --: |\n| | 一 |  |").children[0],
  ).toMatchObject({
    type: "table",
    align: ["left", "center", "right"],
    children: [
      {
        children: [
          { children: [{ value: "a" }] },
          { children: [] },
          { children: [{ value: "b" }] },
        ],
      },
      {
        children: [
          { children: [] },
          { children: [{ value: "一" }] },
          { children: [] },
        ],
      },
    ],
  });
});

test("先頭の BOM は、コードフェンスの字下げと HTML の文字に含めないこと", () => {
  expect(readSyntax("\uFEFF~~~\n\tmake\n~~~").children[0]).toMatchObject({
    type: "code",
    value: "\tmake",
  });
  const document = readSyntax("\uFEFF<pre>\n\tmake\n</pre>");
  expect(document.children[0]).toMatchObject({
    type: "html",
    value: "<pre>\n\tmake\n</pre>",
    position: { start: { offset: 1 } },
  });
  expect(document.position?.start.offset).toBe(1);
});

test("引用のタブの残りを HTML に含め、開始位置は本文のタブの直後に置くこと", () => {
  const [quote] = readSyntax(">\t<div>").children;
  expect(quote).toMatchObject({
    type: "blockquote",
    children: [
      { type: "html", value: "  <div>", position: { start: { offset: 2 } } },
    ],
  });
});
