import type { Root } from "hast";
import { toHtml as stringify } from "hast-util-to-html";

/** HTML の構文木を、HTML の文字列にする。 */
export const toHtml = (tree: Root): string => stringify(tree);
