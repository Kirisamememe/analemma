import type { SyntaxNode } from "@lezer/common";
import type { Code, Html } from "mdast";

import {
  afterColumn,
  afterFenceIndent,
  fenceIndent,
  containerIndent,
  contentLineStart,
} from "../../syntax/blocks/container-indent";
import { literalText } from "../../syntax/blocks/literal-text";
import { decodeText } from "../../syntax/inline/decode-text";
import type { ParseContext } from "../context";

const INFO = /^(?<lang>\S+)(?:\s+(?<meta>.*))?$/sv;

/** コードフェンスの内側の行から、引用、項目、開始フェンスの字下げを除く。 */
export const readCode = (node: SyntaxNode, context: ParseContext): Code => {
  const [opening, closing] = node.getChildren("CodeMark");
  const info = node.getChild("CodeInfo");

  const parts =
    info === null
      ? undefined
      : INFO.exec(context.text(info.from, info.to))?.groups;

  const indent = containerIndent(node, context);
  const extra = fenceIndent(node, context);
  const newline = context.source.indexOf("\n", opening?.to ?? node.from);

  const end =
    closing === undefined
      ? node.to - Number(context.source[node.to - 1] === "\n")
      : context.lineStart(closing.from) - 1;

  let from = newline + 1;

  const value =
    newline < 0 || from >= end
      ? ""
      : context
          .text(from, end)
          .split("\n")
          .map((text) => {
            const result = afterFenceIndent(text, [
              indent({ from, text }),
              extra,
            ]);

            from += text.length + 1;

            return result;
          })
          .join("\n");

  return {
    type: "code",
    lang: parts?.["lang"] === undefined ? null : decodeText(parts["lang"]),
    meta: parts?.["meta"] === undefined ? null : decodeText(parts["meta"]),
    value,
    ...(value === "" && newline >= 0 && newline < end
      ? { data: { hChildren: [{ type: "text", value: "\n" }] } }
      : {}),
    position: context.position(node.from, node.to),
  };
};

/** HTML ブロックの中の字下げを、原稿に書かれた桁で残す。 */
export const readHtml = (node: SyntaxNode, context: ParseContext): Html => {
  const line = contentLineStart(node.from, context);
  const prefix = context.text(line, node.from);
  const indent = containerIndent(node, context)({ from: line, text: prefix });
  const leading = afterColumn(prefix, indent);

  return {
    type: "html",
    value: leading.text + literalText(node, context),
    position: context.position(line + leading.index, node.to),
  };
};
