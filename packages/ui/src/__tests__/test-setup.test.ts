import { expect, test } from "bun:test";

test("テストの失敗の文に出す要素は、大きな画面でも、始めの200字に縮める", () => {
  const root = document.createElement("main");
  root.append(
    ...Array.from({ length: 10_000 }, () => {
      const paragraph = document.createElement("p");
      paragraph.textContent = "冬の朝";

      return paragraph;
    }),
  );

  const inspected = Bun.inspect(root);

  expect(inspected.length).toBeLessThanOrEqual(200);
  expect(inspected.startsWith("<main><p>冬の朝</p>")).toBe(true);
});

test("要素でないノードは、ノードの名前だけを出す", () => {
  expect(Bun.inspect(document.createTextNode("冬の朝"))).toBe("#text");
});
