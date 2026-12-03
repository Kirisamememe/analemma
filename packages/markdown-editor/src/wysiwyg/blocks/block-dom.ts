import { listMarker } from "../widgets";
import type { BlockContext } from "./block-context";
import { blockStyle, offsetCss } from "./block-layout";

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
  if (context.length === 0) {
    return content;
  }

  const block = document.createElement("div");
  const { name, style, markers } = blockStyle(context);

  block.className = name;
  block.style.cssText = style;

  for (const { value, offset } of markers) {
    block.append(listMarker(value, offsetCss(offset)));
  }

  block.append(content);

  return block;
};
