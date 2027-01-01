import { markdownStyles } from "./markdown-styles";

/** selector ごとの、CSS のプロパティ(camelCase)と値。 */
export type Styles = Readonly<Record<string, Readonly<Record<string, string>>>>;

const ROOT = ":where(.markdown)";
const PSEUDO_ELEMENT = /^(?<body>.+?)(?<pseudo>::[a-z\-]+)?$/v;
const CHILD = /^& > (?<list>.+)$/v;

const scope = (key: string): string => {
  const groups = PSEUDO_ELEMENT.exec(key)?.groups;
  const body = groups?.["body"] ?? key;
  const pseudo = groups?.["pseudo"] ?? "";

  if (body === "&") {
    return `${ROOT}${pseudo}`;
  }

  const child = CHILD.exec(body)?.groups?.["list"];

  return child === undefined
    ? `${ROOT} :where(${body})${pseudo}`
    : `${ROOT} > :where(${child})${pseudo}`;
};

const kebab = (property: string): string =>
  property.replaceAll(/[A-Z]/gv, (letter) => `-${letter.toLowerCase()}`);

const rule = (key: string, style: Readonly<Record<string, string>>): string =>
  [
    `  ${scope(key)} {`,
    ...Object.entries(style).map(
      ([property, value]) => `    ${kebab(property)}: ${value};`,
    ),
    "  }",
  ].join("\n");

/** style を、本文の class の中だけに効く、`:where()` で包んだ CSS にする。 */
export const toStyleCss = (styles: Styles): string =>
  [
    "@layer theme, base, components, utilities;",
    "",
    "@layer components {",
    Object.entries(styles)
      .map(([key, style]) => rule(key, style))
      .join("\n\n"),
    "}",
    "",
  ].join("\n");

/** 配布する CSS(`style.css` の中身)を作る。 */
export const styleCss = (): string => toStyleCss(markdownStyles);
