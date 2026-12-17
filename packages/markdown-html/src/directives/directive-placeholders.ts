import type { Element, ElementContent, RootContent } from "hast";
import type { LeafDirective } from "mdast-util-directive";
import type { State } from "mdast-util-to-hast";

import {
  type MarkdownIssue,
  toDirectiveUse,
  UNKNOWN_DIRECTIVE,
} from "@analemma/markdown-parser";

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

/** directive を placeholder の要素に置き換えた記録。 */
export type PlaceholderRegistry = {
  /** placeholder の要素の名前。 */
  readonly tag: string;
  /** placeholder の要素に置き換えた directive。 */
  readonly placeholders: DirectivePlaceholder[];
  /** directive の定義が返した誤り。 */
  readonly faults: MarkdownIssue[];
  /** 描けない directive の `[ ]` の中を、本文とは別に、HTML の構文木にしたもの。 */
  readonly unplaced: (readonly RootContent[])[];
  /** directive の `[ ]` の中を、本文とは別に、HTML の構文木にする関数。 */
  readonly readApart: (node: LeafDirective) => readonly RootContent[];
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
    { faults, placeholders, readApart, tag, unplaced }: PlaceholderRegistry,
    definitions: ReadonlyMap<string, DirectiveDefinition>,
  ) =>
  (state: State, node: LeafDirective): Element | undefined => {
    const resolution = resolutionOf(node, definitions);

    if (resolution.fault !== undefined) {
      faults.push({
        code: resolution.fault.code,
        start: node.position?.start.offset ?? 0,
        end: node.position?.end.offset ?? 0,
        values: resolution.fault.values ?? {},
      });
    }

    if (resolution.render === undefined) {
      unplaced.push(readApart(node));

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
