import { describe, expect, test } from "bun:test";

import { branchLines } from "../branch-lines";

describe("branchLines", () => {
  test("見出しの下と group の子の間は同じ長さで空け、repeat の要素の後だけを広く空ける", () => {
    const place = { target: "item", isFirst: false, isLast: false } as const;

    expect(branchLines({ ...place, parent: "group" }).gap).toBe(
      "gapBeforeChild",
    );
    expect(branchLines({ ...place, parent: "repeat", isFirst: true }).gap).toBe(
      "gapBeforeChild",
    );
    expect(branchLines({ ...place, parent: "repeat" }).gap).toBe(
      "gapAfterItem",
    );
  });

  test("後に子が続く区間は、親の列を下まで通し、その上に、つなぐ先への枝を重ねる", () => {
    const place = { parent: "repeat", isFirst: false, isLast: false } as const;

    expect(
      branchLines({
        parent: "group",
        target: "field",
        isFirst: false,
        isLast: false,
      }).beside,
    ).toEqual(["through", "elbowToField"]);
    expect(branchLines({ ...place, target: "item" }).beside).toEqual([
      "through",
      "elbowToItem",
    ]);
    expect(branchLines({ ...place, target: "add" }).beside).toEqual([
      "through",
      "elbowToAdd",
    ]);
  });

  test("最後の子の区間は、枝で止め、親の列を下へ通さない", () => {
    const place = { parent: "repeat", isFirst: false, isLast: true } as const;

    expect(
      branchLines({
        parent: "group",
        target: "field",
        isFirst: false,
        isLast: true,
      }).beside,
    ).toEqual(["elbowToField"]);
    expect(branchLines({ ...place, target: "item" }).beside).toEqual([
      "elbowToItem",
    ]);
    expect(branchLines({ ...place, target: "add" }).beside).toEqual([
      "elbowToAdd",
    ]);
  });

  test("見出しへの枝は `GroupMarker` が描くので、区間の線には重ねない", () => {
    const place = {
      parent: "group",
      target: "heading",
      isFirst: false,
    } as const;

    expect(branchLines({ ...place, isLast: false }).beside).toEqual([
      "through",
    ]);
    expect(branchLines({ ...place, isLast: true }).beside).toEqual([]);
  });

  test("つなぐ先の無い区間は、最後でも、親の列を下まで通す", () => {
    expect(
      branchLines({
        parent: "group",
        target: undefined,
        isFirst: false,
        isLast: true,
      }).beside,
    ).toEqual(["through"]);
  });
});
