import { describe, expect, test } from "bun:test";

import { markdownSizes as sizes } from "@analemma/markdown-theme";

import { looksOf, plannedFor, type Scene } from "../../../testing/look-scenes";
import { publicTreeOf } from "../../../testing/public-tree";

const layout = (scene: Scene) =>
  plannedFor(scene).flatMap((look) =>
    look.kind === "line" &&
    (look.name === "mde-list" || look.name === "mde-quote")
      ? [look.style?.split(";")[0]]
      : [],
  );

const level = (depth: number, quotes = 0): string =>
  `--mde-block-inset: calc(${String(quotes)} * ${sizes.quoteIndent} + ${String(depth + 1)} * ${sizes.listIndent})`;

describe("箇条書きの表示の字下げ", () => {
  const doc = "  - 親\n  1. A\n\n    2. B";

  test("B の字下げが4空白なら独立した箇条書き、5空白なら A の子として編集と公開の表示がそろうこと", () => {
    const nested = doc.replace("    2.", "     2.");

    const itemB = { children: [{ children: [{ value: "B" }] }] };

    expect(publicTreeOf(doc)).toMatchObject({
      children: [{}, { start: 1 }, { start: 2, children: [itemB] }],
    });
    expect(layout({ doc })).toEqual([level(0), level(0), level(0)]);
    expect(publicTreeOf(nested)).toMatchObject({
      children: [
        {},
        {
          start: 1,
          children: [{ children: [{}, { start: 2, children: [itemB] }] }],
        },
      ],
    });
    expect(layout({ doc: nested })).toEqual([level(0), level(0), level(1)]);
  });

  test("同じ階層は Markdown のソースの字下げの幅によらずそろい、カーソルのある行だけ元の記法を出すこと", () => {
    expect(layout({ doc })).toEqual([level(0), level(0), level(0)]);
    expect(looksOf({ doc })).toContain("hide     ");
    const editing = { doc, cursor: doc.indexOf("B") };
    expect(layout(editing)).toEqual([level(0), level(0)]);
    expect(looksOf(editing)).not.toContain("hide     ");
  });

  test("引用の中の箇条書きは、親と子の深さで字下げし、Markdown のソースのタブを隠すこと", () => {
    const nested = "> - 親\n> \t- 子\n> - 次";
    expect(layout({ doc: nested })).toEqual([
      level(0, 1),
      level(1, 1),
      level(0, 1),
    ]);
    expect(looksOf({ doc: nested })).toContain("hide \t");
  });

  test("同じ段落の次の行と、空行を挟んだ段落を、その項目の本文の列にそろえること", () => {
    const continued = "- 親\n  - 子\n    続き\n\n    次の段落";
    expect(layout({ doc: continued })).toEqual([
      level(0),
      level(1),
      level(1),
      level(1),
    ]);
  });

  test("親と同じ行から始まる子の項目では、折り返した行に、子の1段分の字下げを足すこと", () => {
    const nested = "- Parent\n- - ChildOne with a long paragraph\n  - ChildTwo";

    expect(layout({ doc: nested })).toEqual([level(0), level(1), level(1)]);
    expect(layout({ doc: nested, cursor: nested.indexOf("ChildOne") })).toEqual(
      [level(0), level(1)],
    );
  });

  test("番号が複数桁になっても、開始番号に項目順を足し、同じリストの本文の列をそろえること", () => {
    const numbered = "99) A\n1) B\n2) C";
    expect(layout({ doc: numbered })).toEqual([level(0), level(0), level(0)]);
    expect(
      looksOf({ doc: numbered }).filter((look) => look.startsWith("widget")),
    ).toEqual([
      "widget number:99 99) ",
      "widget number:100 1) ",
      "widget number:101 2) ",
    ]);
  });

  test("親の番号が長くても、子は1段だけ深くすること", () => {
    const numbered = "99999. 親\n       - 子";
    expect(layout({ doc: numbered })).toEqual([level(0), level(1)]);
  });

  test("子の項目に続く見出しとフェンスを子の本文の列に置くこと", () => {
    const source =
      "- Root\n  - Child\n\n    ## Heading\n\n    ~~~\n    Code\n    ~~~\n\n    Para\n- Next";

    expect(layout({ doc: source })).toEqual([
      level(0),
      level(1),
      level(1),
      level(1),
      level(1),
      level(1),
      level(1),
      level(0),
    ]);
  });

  test("引用内のコードに書いたタブや大なり記号を残し、項目とフェンスの字下げを隠すこと", () => {
    const line = ">     \t>  本文";
    const source = `> - 親\n>\n>     ~~~\n${line}\n>     ~~~`;
    const from = source.indexOf(line);

    const hides = plannedFor({ doc: source }).flatMap((look) =>
      look.kind === "hide" &&
      look.from >= from &&
      look.from < from + line.length
        ? [source.slice(look.from, look.to)]
        : [],
    );

    expect(hides.toSorted()).toEqual(["    ", "> "]);
  });

  test("コードの行で項目の字下げがタブの途中までなら、残った桁を表示すること", () => {
    const source = "- 項目\n\n  ~~~\n\t値\n  ~~~";
    expect(publicTreeOf(source)).toMatchObject({
      children: [
        { children: [{ children: [{}, { type: "code", value: "  値" }] }] },
      ],
    });
    expect(layout({ doc: source })).toContain(level(0));
    expect(plannedFor({ doc: source })).toContainEqual({
      kind: "line",
      name: "mde-list-continuation",
      from: source.indexOf("\t"),
      style: "--mde-list-code-spaces: 2ch",
    });
  });

  test("チェック済みでもカーソルが本文にあれば記号、チェックボックス、字下げを元の記法に戻すこと", () => {
    const task = ">   - [x] 確認";
    expect(layout({ doc: task })).toEqual([level(0, 1)]);
    expect(looksOf({ doc: task, cursor: task.length })).toEqual([
      "line mde-quote @0",
    ]);
  });
});
