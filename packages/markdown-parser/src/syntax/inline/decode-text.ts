import { decodeHTMLStrict } from "entities/decode";
import { decodeNumericCharacterReference } from "micromark-util-decode-numeric-character-reference";

const ESCAPE_OR_REFERENCE =
  /\\[\p{ASCII}&&[\p{P}\p{S}]]|&(?:#\d{1,7}|#[xX][\da-fA-F]{1,6}|[a-zA-Z][\da-zA-Z]{0,30});/gv;

/** Markdown の文字列に書かれた escape と文字参照をデコードする。 */
export const decodeText = (text: string): string =>
  text.replaceAll(ESCAPE_OR_REFERENCE, (token) => {
    if (token.startsWith("\\")) {
      return token.slice(1);
    }

    if (!token.startsWith("&#")) {
      return decodeHTMLStrict(token);
    }

    const hexadecimal = token.charAt(2).toLowerCase() === "x";

    return decodeNumericCharacterReference(
      token.slice(hexadecimal ? "&#x".length : "&#".length, -1),
      hexadecimal ? 16 : 10,
    );
  });
