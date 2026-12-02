import { describe, expect, test } from "bun:test";

import { looksOf, plannedFor, type Scene } from "../../../testing/look-scenes";

const layout = (scene: Scene) =>
  plannedFor(scene).flatMap((look) =>
    look.kind === "line" && look.name.includes("mde-list") ? [look.style] : [],
  );

const level = (indent: number, width = 4): string =>
  `--mde-list-indent: ${String(indent)}ch; --mde-list-width: ${String(width)}ch`;

describe("箇条書きの表示の字下げ", () => {
  const doc = "  - 親\n  1. A\n\n    2. B";

  test("同じ階層は原稿の字下げの幅によらずそろい、カーソルのある行だけ元の記法を出すこと", () => {
    expect(layout({ doc })).toEqual([level(0), level(0), level(0)]);
    expect(looksOf({ doc })).toContain("hide     ");
    const editing = { doc, cursor: doc.indexOf("B") };
    expect(layout(editing)).toEqual([level(0), level(0)]);
    expect(looksOf(editing)).not.toContain("hide     ");
  });

  test("引用の中でも構文木の入れ子を一段深くし、タブを表示の幅に足さないこと", () => {
    const nested = "> - 親\n> \t- 子\n> - 次";
    expect(layout({ doc: nested })).toEqual([level(0), level(4), level(0)]);
    expect(looksOf({ doc: nested })).toContain("hide \t");
  });

  test("続きの段落と折り返しは、その項目の本文の列を使うこと", () => {
    const continued = "- 親\n  - 子\n    続き\n\n    次の段落";
    expect(layout({ doc: continued })).toEqual([
      level(0),
      level(4),
      level(4),
      level(4),
    ]);
  });

  test("番号が複数桁になっても、開始番号に項目順を足し、同じリストの本文の列をそろえること", () => {
    const numbered = "99) A\n1) B\n2) C";
    expect(layout({ doc: numbered })).toEqual([
      level(0, 5),
      level(0, 5),
      level(0, 5),
    ]);
    expect(
      looksOf({ doc: numbered }).filter((look) => look.startsWith("widget")),
    ).toEqual([
      "widget number:99 99) ",
      "widget number:100 1) ",
      "widget number:101 2) ",
    ]);
  });

  test("親の番号が長いリストでは、子を親の本文の列から始めること", () => {
    const numbered = "99999. 親\n       - 子";
    expect(layout({ doc: numbered })).toEqual([level(0, 7), level(7)]);
  });

  test("チェック済みでもカーソルが本文にあれば記号、チェックボックス、字下げを原文に戻すこと", () => {
    const task = ">   - [x] 確認";
    expect(layout({ doc: task })).toEqual([level(0)]);
    expect(looksOf({ doc: task, cursor: task.length })).toEqual([
      "line mde-quote @0",
    ]);
  });
});
