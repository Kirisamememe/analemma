import { expect, test } from "bun:test";
import type { Element } from "hast";

import { openLinksInNewTab } from "../open-links-in-new-tab";

const link = (properties: Element["properties"]): Element => ({
  type: "element",
  tagName: "a",
  properties,
  children: [],
});

const paragraph = (children: Element["children"]): Element => ({
  type: "element",
  tagName: "p",
  properties: {},
  children,
});

test("入れ子の中の、外へのリンクだけを別のタブで開くリンクにする", () => {
  const inside = [link({ href: "#fn-1" }), link({ id: "名前だけ" })];
  const href = "https://example.test/";

  expect(
    openLinksInNewTab(paragraph([paragraph([link({ href })]), ...inside])),
  ).toEqual(
    paragraph([
      paragraph([link({ href, rel: ["noreferrer"], target: "_blank" })]),
      ...inside,
    ]),
  );
});
