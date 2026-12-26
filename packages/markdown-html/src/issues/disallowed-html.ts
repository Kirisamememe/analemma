import type { Element, Nodes, Properties, Root, RootContent } from "hast";
import { raw } from "hast-util-raw";
import { type Schema, sanitize } from "hast-util-sanitize";
import { find, html } from "property-information";
import { VFile } from "vfile";

import type { MarkdownIssue } from "@analemma/markdown-parser";

import { rootOf } from "../sanitize/clean-html";
import { completePositions } from "./complete-positions";
import {
  DISALLOWED_HTML_ATTRIBUTE,
  DISALLOWED_HTML_ELEMENT,
} from "./html-issue";
import { splitRawLines } from "./raw-lines";
import { writtenRangeOf, writtenRangesOf } from "./written-ranges";

/** 許可していない HTML を探すのに使うもの。 */
export type SearchContext = {
  /** 本文の文字列。 */
  readonly source: string;
  /** 許可の一覧。 */
  readonly schema: Schema;
};

/** 本文の中の位置が分かる要素。 */
type Located = {
  /** 要素。 */
  readonly element: Element;
  /** 通す前と後で、同じ要素を引き当てるキー。 */
  readonly key: string;
};

/** 要素と、その要素から消えたもの。 */
type Loss = {
  /** 要素。 */
  readonly element: Element;
  /** 消えた要素・属性・属性の値。 */
  readonly lost: readonly Lost[];
};

/** 消えた要素か、消えた属性か、消えた属性の値。 */
type Lost = {
  /** どの誤りかを表すコード。 */
  readonly code: string;
  /** 誤りに付随する値。 */
  readonly values: Readonly<Record<string, string>>;
};

const elementsOf = (node: Nodes): Element[] => {
  const inner =
    "children" in node
      ? node.children.flatMap((child) => elementsOf(child))
      : [];

  return node.type === "element" ? [node, ...inner] : inner;
};

const locatedOf = (node: Nodes): Located[] =>
  elementsOf(node).flatMap((element) => {
    const start = element.position?.start.offset;
    const end = element.position?.end.offset;

    return start === undefined || end === undefined
      ? []
      : [
          {
            element,
            key: `${String(start)}:${String(end)}:${element.tagName}`,
          },
        ];
  });

const sizeOf = (value: Properties[string]): number =>
  Array.isArray(value) ? value.length : 1;

const lostProperties = (before: Properties, after: Properties): string[] =>
  Object.keys(before).filter(
    (name) => !(name in after) || sizeOf(after[name]) < sizeOf(before[name]),
  );

const lostOf = (element: Element, after: Properties | undefined): Lost[] =>
  after === undefined
    ? [{ code: DISALLOWED_HTML_ELEMENT, values: { element: element.tagName } }]
    : lostProperties(element.properties, after).map((name) => ({
        code: DISALLOWED_HTML_ATTRIBUTE,
        values: {
          element: element.tagName,
          attribute: find(html, name).attribute,
        },
      }));

/** 本文に書いた HTML を、本文の中の位置を持つ要素にする。 */
const locateHtml = (written: RootContent[]): Root =>
  completePositions(
    rootOf(raw({ type: "root", children: written }, { file: new VFile() })),
  );

/** 許可の一覧を通すと消える要素・属性・属性の値を、誤りにする。 */
export const findDisallowedHtml = (
  children: readonly RootContent[],
  { schema, source }: SearchContext,
): MarkdownIssue[] => {
  const written = splitRawLines(children, source);
  const before = locateHtml(written);

  const kept = new Map(
    locatedOf(sanitize(before, schema)).map(({ element, key }) => [
      key,
      element.properties,
    ]),
  );

  const losses = locatedOf(before).flatMap(({ element, key }): Loss[] => {
    const lost = lostOf(element, kept.get(key));

    return lost.length === 0 ? [] : [{ element, lost }];
  });

  const ranges = losses.length === 0 ? undefined : writtenRangesOf(written);

  return losses.flatMap(({ element, lost }) => {
    const range =
      ranges === undefined ? undefined : writtenRangeOf(element, ranges);

    return range === undefined
      ? []
      : lost.map(({ code, values }) => ({
          code,
          start: range.start,
          end: range.end,
          values,
        }));
  });
};
