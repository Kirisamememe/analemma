import { expect, test } from "bun:test";

import { isPinnedOrder } from "@/features/tags/pinning/is-pinned-order";

const a = "019b0000-0000-7000-8000-00000000000a";
const b = "019b0000-0000-7000-8000-00000000000b";
const c = "019b0000-0000-7000-8000-00000000000c";

test("今の固定タグを1回ずつ含む並びだけを受け付け、ID の大文字と小文字は区別しないこと", () => {
  expect(isPinnedOrder([], [])).toBe(true);
  expect(isPinnedOrder([a, b], [b, a])).toBe(true);
  expect(isPinnedOrder([a, b], [b.toUpperCase(), a])).toBe(true);

  for (const requested of [[a], [a, a], [a, b, c], [a, c], []]) {
    expect(isPinnedOrder([a, b], requested)).toBe(false);
  }

  expect(isPinnedOrder([a, b], [a, a.toUpperCase()])).toBe(false);
});
