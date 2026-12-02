import type { MarkdownConfig } from "@lezer/markdown";

import { inlineParser } from "../inline-parser";

const ADDRESS =
  /(?:https?:\/\/(?:[^\s\/\\@?#<>\[\]]+@)?|www\.)(?<host>[\p{L}\p{M}\p{N}_\-]+(?:\.[\p{L}\p{M}\p{N}_\-]+)*)(?::\d+)?(?:[\/?#][^\s<]*)?/ivy;

const WORD = /\w/v;
const PUNCTUATION = /[?!.,:*_~]/v;
const ENTITY = /^&(?:#\d+|#x[\da-f]+|[\da-z]+);$/iv;
const IN_LABEL = /^(?:[^\[\]]|\[[^\[\]]*\])*/v;

const linkLength = (address: string): number => {
  let unmatched = 0;

  for (const character of address) {
    unmatched += Number(character === ")") - Number(character === "(");
  }

  let end = address.length;

  for (;;) {
    const last = address.charAt(end - 1);

    if (PUNCTUATION.test(last)) {
      end -= 1;
    } else if (last === ")" && unmatched > 0) {
      end -= 1;
      unmatched -= 1;
    } else if (last === ";") {
      const start = address.lastIndexOf("&", end - 1);

      if (start < 0 || !ENTITY.test(address.slice(start, end))) {
        return end;
      }

      end = start;
    } else {
      return end;
    }
  }
};

/** 行の中に直接書いた HTTP URL を読む。 */
export const webLinks: MarkdownConfig = {
  parseInline: [
    inlineParser({
      name: "WebLink",
      before: "Autolink",
      starts: [72, 104, 119],
      read: ({ cx, pos }) => {
        const offset = pos - cx.offset;

        if (offset > 0 && WORD.test(cx.text.charAt(offset - 1))) {
          return -1;
        }

        ADDRESS.lastIndex = offset;
        const match = ADDRESS.exec(cx.text);
        const host = match?.groups?.["host"];

        if (!match || !host) {
          return -1;
        }

        const labels = host.split(".");

        if (
          (match[0].startsWith("w") &&
            (!match[0].startsWith("www.") || labels.length < 2)) ||
          labels.slice(-2).some((label) => label.includes("_"))
        ) {
          return -1;
        }

        const address = cx.hasOpenLink
          ? (IN_LABEL.exec(match[0])?.[0] ?? "")
          : match[0];

        return cx.addElement(cx.elt("URL", pos, pos + linkLength(address)));
      },
    }),
  ],
};
