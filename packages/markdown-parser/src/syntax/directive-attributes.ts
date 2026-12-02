import { decodeHTMLAttribute } from "entities/decode";

/** directive の属性の、1つ分の書き方。 */
export const ATTRIBUTE =
  /[\t ]+|[#.][^\t\n\r "#'.<=>`\}]+|[^\s[[\p{P}\p{S}]--[\u{10000}-\u{10FFFF}\-_]]][^\s[[\p{P}\p{S}]--[\u{10000}-\u{10FFFF}\-.:_]]]*(?:[\t ]*=[\t ]*(?:"[^"]*"(?=[\t \}])|'[^']*'(?=[\t \}])|[^\t\n\r "'<=>`\}]+))?/gvy;

const PAIR = /^(?<key>[^\t =]+)(?:[\t ]*=[\t ]*(?<value>.*))?$/sv;
const QUOTED = /^(?:"[^"]*"|'[^']*')$/sv;
const BLANK = /^[\t ]+$/v;

const entryOf = (token: string): [string, string] => {
  if (token.startsWith("#")) {
    return ["id", token.slice(1)];
  }

  if (token.startsWith(".")) {
    return ["class", token.slice(1)];
  }

  const { key = token, value = "" } = PAIR.exec(token)?.groups ?? {};

  return [key, QUOTED.test(value) ? value.slice(1, -1) : value];
};

/** directive の `{ }` の中の属性を、名前と値にして読む。 */
export const attributesOf = (braces: string): Record<string, string> => {
  const attributes = new Map<string, string>();

  for (const [token] of braces.slice(1).matchAll(ATTRIBUTE)) {
    if (!BLANK.test(token)) {
      const [key, raw] = entryOf(token);
      const value = decodeHTMLAttribute(raw);
      const previous = attributes.get(key);
      attributes.set(
        key,
        key === "class" && previous ? `${previous} ${value}` : value,
      );
    }
  }

  return Object.fromEntries(attributes);
};
