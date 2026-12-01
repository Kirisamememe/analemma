import { expect, test } from "bun:test";

import { slotTagFor } from "../directive-slots";

test("本文に書かれていない名前を選ぶこと", () => {
  const first = slotTagFor("普通の本文");
  const second = slotTagFor(`<${first}>`);
  const third = slotTagFor(`<${first}> と <${second.toUpperCase()}>`);

  expect(second).not.toBe(first);
  expect(third).not.toBe(first);
  expect(third).not.toBe(second);
});
