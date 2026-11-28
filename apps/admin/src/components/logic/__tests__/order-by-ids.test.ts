import { describe, expect, test } from "bun:test";

import { orderByIds } from "@/components/logic/order-by-ids";

const item = (id: string) => ({ id });

describe("orderByIds", () => {
  test("送っている並びが無ければ、server の並びのまま返す", () => {
    const items = [item("a"), item("b")];

    expect(orderByIds(items, undefined)).toBe(items);
  });

  test("送っている並びの順に並べ、後から増えた行は server の順で後ろに付ける", () => {
    expect(
      orderByIds(
        [item("a"), item("x"), item("b"), item("y"), item("c")],
        ["c", "a", "b"],
      ).map(({ id }) => id),
    ).toEqual(["c", "a", "b", "x", "y"]);
  });

  test("送った後に消えた行は飛ばす", () => {
    expect(
      orderByIds([item("a"), item("c")], ["c", "b", "a"]).map(({ id }) => id),
    ).toEqual(["c", "a"]);
  });
});
