import type { Element, ElementContent } from "hast";
import type { LeafDirective } from "mdast-util-directive";
import type { State } from "mdast-util-to-hast";

/** 場所取りの要素に置き換えた directive。 */
export type DirectiveSlot = {
  /** 構文木の directive。 */
  readonly node: LeafDirective;
  /** `[ ]` の中を、HTML の構文木にしたもの。 */
  readonly children: readonly ElementContent[];
};

/** 場所取りの要素が、何番目の directive かを持つプロパティ。 */
export const SLOT_INDEX = "dataSlot";

const SLOT_TAG = "markdown-directive";

const unusedTag = (lower: string, tag: string): string =>
  lower.includes(tag) ? unusedTag(lower, `${tag}-x`) : tag;

/** 本文に書かれていない、場所取りの要素の名前を選ぶ。 */
export const slotTagFor = (source: string): string =>
  unusedTag(source.toLowerCase(), SLOT_TAG);

/** directive を場所取りの要素に置き換え、中身を控える handler を作る。 */
export const createSlotHandler =
  (slotTag: string, slots: DirectiveSlot[]) =>
  (state: State, node: LeafDirective): Element => {
    const placeholder: Element = {
      type: "element",
      tagName: slotTag,
      properties: { [SLOT_INDEX]: String(slots.length) },
      children: [],
    };

    slots.push({ node, children: state.all(node) });
    state.patch(node, placeholder);

    return placeholder;
  };

/** 場所取りの要素が指す、directive の番号を返す。 */
export const slotIndexOf = (
  { properties, tagName }: Element,
  slotTag: string,
): number | undefined =>
  tagName === slotTag ? Number(properties[SLOT_INDEX]) : undefined;
