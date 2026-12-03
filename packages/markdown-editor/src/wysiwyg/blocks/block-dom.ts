import { listMarker } from "../widgets";
import type { BlockContext } from "./block-context";

/** 引用と箇条書きの見た目が同じか。 */
export const sameContext = (
  a: BlockContext = [],
  b: BlockContext = [],
): boolean =>
  a.length === b.length && a.every((level, index) => level === b[index]);

/** 表や画像の外に、引用の線と箇条書きの記号を置く。 */
export const wrapBlock = (
  content: HTMLElement,
  context: BlockContext = [],
): HTMLElement => {
  let block = content;

  for (const level of context.toReversed()) {
    const wrapper = document.createElement("div");
    wrapper.className = "mde-block";

    if (level === "quote") {
      wrapper.classList.add("mde-quote");
    } else if (level === "indent") {
      wrapper.classList.add("mde-block-indent");
    } else {
      wrapper.append(listMarker(level));
    }

    wrapper.append(block);
    block = wrapper;
  }

  return block;
};
