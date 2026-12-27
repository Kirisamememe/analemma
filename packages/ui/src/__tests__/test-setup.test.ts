import { afterEach, expect, mock, test } from "bun:test";

afterEach(() => {
  document.getSelection()?.removeAllRanges();
  document.body.replaceChildren();
});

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

test("selectionchange を受けてカーソルを同じ位置に置き直しても、selectionchange を繰り返さない", () => {
  const text = document.createTextNode("冬の朝");
  const selection = document.getSelection();

  const keepCursor = mock(() => {
    selection?.collapse(text, 1);
  });

  document.body.append(text);
  document.addEventListener("selectionchange", keepCursor);
  selection?.collapse(text, 1);
  document.removeEventListener("selectionchange", keepCursor);

  expect(keepCursor).toHaveBeenCalledTimes(1);
});

test("カーソルを別の位置に置くと、選んでいた範囲を解いて動き、null を渡すと無くなる", () => {
  const text = document.createTextNode("冬の朝");
  const selection = document.getSelection();

  document.body.append(text);
  selection?.setBaseAndExtent(text, 0, text, 2);
  selection?.collapse(text, 0);

  expect(selection?.isCollapsed).toBe(true);

  selection?.collapse(text, 3);

  expect(selection?.anchorOffset).toBe(3);

  selection?.collapse(null);

  expect(selection?.rangeCount).toBe(0);
});
