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
  const attributes: Record<string, string> = {};

  for (const [token] of braces.slice(1, -1).matchAll(ATTRIBUTE)) {
    const [key, value] = BLANK.test(token) ? ["", ""] : entryOf(token);
    const previous = attributes[key];

    if (key !== "") {
      attributes[key] =
        key === "class" && previous !== undefined
          ? `${previous} ${value}`
          : value;
    }
  }

  return attributes;
};
