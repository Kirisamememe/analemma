import type { Element, Properties } from "hast";

const LANGUAGE = /^language-(?<name>.+)$/v;

/** コードブロックの `pre` に付ける、言語の名前の属性を返す。 */
export const codeLanguageOf = ({ children, tagName }: Element): Properties => {
  const code = children.find((child) => child.type === "element");

  if (tagName !== "pre" || code?.tagName !== "code") {
    return {};
  }

  const name = (code.properties.className ?? [])
    .map((value) => LANGUAGE.exec(value)?.groups?.["name"])
    .find((value) => value !== undefined);

  return name === undefined ? {} : { dataLanguage: name };
};
