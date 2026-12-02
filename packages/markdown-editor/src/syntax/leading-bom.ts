import type { MarkdownConfig } from "@lezer/markdown";

const BOM = "﻿";

/** 本文の先頭の BOM を、行の文字として読まずに飛ばす拡張。 */
export const leadingBom: MarkdownConfig = {
  parseBlock: [
    {
      name: "LeadingBom",
      before: "LinkReference",
      parse: (cx, line) => {
        if (
          cx.lineStart > 0 ||
          line.basePos > 0 ||
          !line.text.startsWith(BOM)
        ) {
          return false;
        }

        line.moveBase(BOM.length);

        if (line.skipSpace(BOM.length) < line.text.length) {
          return null;
        }

        cx.nextLine();

        return true;
      },
    },
  ],
};
