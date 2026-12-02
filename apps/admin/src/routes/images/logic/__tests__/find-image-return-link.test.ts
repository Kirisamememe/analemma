import { expect, test } from "bun:test";

import { findImageReturnLink } from "../find-image-return-link";

const links = ["/images/7", "/images/5", "/images/3"].map((pathname) => ({
  pathname,
}));

test("同じ href のリンクがあれば、一覧の途中でもその画像に戻る", () => {
  expect(
    findImageReturnLink(links.toReversed(), { href: "/images/5", index: 0 }),
  ).toBe(links[1]);
});

test("元の画像が無ければ、タイトル順でも同じ位置の画像に戻る", () => {
  expect(findImageReturnLink(links, { href: "/images/1", index: 1 })).toBe(
    links[1],
  );
});

test("一覧が短くなれば最後の画像に戻り、一覧が空なら戻り先は無い", () => {
  expect(findImageReturnLink(links, { href: "/images/1", index: 3 })).toBe(
    links.at(-1),
  );
  const empty: typeof links = [];
  expect(
    findImageReturnLink(empty, { href: "/images/1", index: 3 }),
  ).toBeUndefined();
});
