import { createMarkdownParser } from "@analemma/markdown-parser";

const parser = createMarkdownParser();

/** 公開用の解析器が本文から作る構文木(mdast)を、位置を除いて返す。 */
export const publicTreeOf = (doc: string): unknown =>
  JSON.parse(
    JSON.stringify(parser.parse(doc).tree, (key, value: unknown) =>
      key === "position" ? undefined : value,
    ),
  );
