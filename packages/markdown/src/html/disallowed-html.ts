import type { Element, Nodes, Properties } from "hast";
import { find, html } from "property-information";

import type { MarkdownIssue } from "../markdown-issue";
import type { Cleaned } from "./clean-html";

/** 許可していない要素を表す、誤りのコード。 */
export const DISALLOWED_HTML_ELEMENT = "disallowed-html-element";

/** 許可していない属性か、属性の値を表す、誤りのコード。 */
export const DISALLOWED_HTML_ATTRIBUTE = "disallowed-html-attribute";

/** 本文の中の位置が分かる要素。 */
type Located = {
  /** 要素。 */
  readonly element: Element;
  /** 本文の文字列の中の、要素の始まりの位置。 */
  readonly start: number;
  /** 本文の文字列の中の、要素の終わりの位置。 */
  readonly end: number;
  /** 通す前と後で、同じ要素を引き当てるキー。 */
  readonly key: string;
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
            start,
            end,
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

const issuesOf = (
  { element, end, start }: Located,
  after: Properties | undefined,
): MarkdownIssue[] =>
  after === undefined
    ? [
        {
          code: DISALLOWED_HTML_ELEMENT,
          start,
          end,
          values: { element: element.tagName },
        },
      ]
    : lostProperties(element.properties, after).map((name) => ({
        code: DISALLOWED_HTML_ATTRIBUTE,
        start,
        end,
        values: {
          element: element.tagName,
          attribute: find(html, name).attribute,
        },
      }));

/** 許可の一覧を通して消えた要素・属性・属性の値を、誤りにする。 */
export const findDisallowedHtml = ({
  after,
  before,
}: Cleaned): MarkdownIssue[] => {
  const kept = new Map(
    locatedOf(after).map(({ element, key }) => [key, element.properties]),
  );

  return locatedOf(before).flatMap((located) =>
    issuesOf(located, kept.get(located.key)),
  );
};
