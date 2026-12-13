import { toString } from "mdast-util-to-string";

import { createMarkdownParser } from "@analemma/markdown-parser";

const parser = createMarkdownParser();

/** 見出しの記法を、公開用の解析器で読み、記号を除いた平文にする。 */
export const plainHeading = (source: string): string =>
  toString(parser.parse(source).tree, { includeHtml: false });

/** 平文を、見出しの中で同じ平文に読まれる書き方にする。 */
export const escapedHeading = (plain: string): string =>
  plain
    .replaceAll(/[\\`*_~\[\]<]/gv, String.raw`\$&`)
    .replaceAll(/&(?=#?[\p{L}\p{N}]+;)/gv, String.raw`\&`)
    .replace(/(?<=^|[\t ])#(?=#*$)/v, String.raw`\#`);
