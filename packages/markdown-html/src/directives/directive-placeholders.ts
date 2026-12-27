import type { Element, ElementContent } from "hast";
import type { LeafDirective } from "mdast-util-directive";
import type { State } from "mdast-util-to-hast";

import { toDirectiveUse, UNKNOWN_DIRECTIVE } from "@analemma/markdown-parser";

import type {
  DirectiveDefinition,
  DirectiveRender,
  DirectiveResolution,
} from "./directive-definition";

/** placeholder の要素に置き換えた directive。 */
export type DirectivePlaceholder = {
  /** directive の場所に置く要素を作る関数。 */
  readonly render: DirectiveRender;
  /** `[ ]` の中を、HTML の構文木にしたもの。 */
  readonly children: readonly ElementContent[];
};

/** 描けるかを決めた directive。 */
export type ResolvedDirective = {
  /** Markdown の構文木の directive。 */
  readonly node: LeafDirective;
  /** 描けるかを決めた結果。 */
  readonly resolution: DirectiveResolution;
};

/** directive を placeholder の要素に置き換えた記録。 */
export type PlaceholderRegistry = {
  /** placeholder の要素の名前。 */
  readonly tag: string;
  /** placeholder の要素に置き換えた directive。 */
  readonly placeholders: DirectivePlaceholder[];
  /** 描けないものも含む、本文の directive。 */
  readonly resolved: ResolvedDirective[];
};

/** placeholder の要素が、何番目の directive かを持つプロパティ。 */
export const PLACEHOLDER_INDEX = "dataIndex";

const PLACEHOLDER_TAG = "markdown-directive";

const unusedTag = (lower: string, tag: string): string =>
  lower.includes(tag) ? unusedTag(lower, `${tag}-x`) : tag;

/** 本文に書かれていない、placeholder の要素の名前を選ぶ。 */
export const placeholderTagFor = (source: string): string =>
  unusedTag(source.toLowerCase(), PLACEHOLDER_TAG);

const resolutionOf = (
  node: LeafDirective,
  definitions: ReadonlyMap<string, DirectiveDefinition>,
): DirectiveResolution =>
  definitions.get(node.name)?.resolve(toDirectiveUse(node)) ?? {
    fault: { code: UNKNOWN_DIRECTIVE, values: { name: node.name } },
  };

/** 描ける directive を、placeholder の要素に置き換える handler を作る。 */
export const createPlaceholderHandler =
  (
    { placeholders, resolved, tag }: PlaceholderRegistry,
    definitions: ReadonlyMap<string, DirectiveDefinition>,
  ) =>
  (state: State, node: LeafDirective): Element | undefined => {
    const resolution = resolutionOf(node, definitions);

    resolved.push({ node, resolution });

    if (resolution.render === undefined) {
      return undefined;
    }

    const placeholder: Element = {
      type: "element",
      tagName: tag,
      properties: { [PLACEHOLDER_INDEX]: String(placeholders.length) },
      children: [],
    };

    placeholders.push({
      render: resolution.render,
      children: state.all(node),
    });
    state.patch(node, placeholder);

    return placeholder;
  };

/** placeholder の要素が指す、directive の番号を返す。 */
export const placeholderIndexOf = (
  { properties, tagName }: Element,
  tag: string,
): number | undefined =>
  tagName === tag ? Number(properties[PLACEHOLDER_INDEX]) : undefined;
