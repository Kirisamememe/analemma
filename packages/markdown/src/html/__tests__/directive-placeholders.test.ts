import { expect, test } from "bun:test";

import { placeholderTagFor } from "../directive-placeholders";

test("本文に書かれていない名前を選ぶこと", () => {
  const first = placeholderTagFor("普通の本文");
  const second = placeholderTagFor(`<${first}>`);
  const third = placeholderTagFor(`<${first}> と <${second.toUpperCase()}>`);

  expect(second).not.toBe(first);
  expect(third).not.toBe(first);
  expect(third).not.toBe(second);
});
