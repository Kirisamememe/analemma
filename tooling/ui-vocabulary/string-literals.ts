import { Visitor, type Program } from "oxc-parser";

/** ソースの中の文字列(文字列リテラルと、テンプレートリテラルの固定の部分)。 */
export type StringLiteral = {
  /** 文字列の中身。 */
  readonly value: string;
  /** 始まりの位置。 */
  readonly start: number;
  /** 終わりの位置。 */
  readonly end: number;
};

/** ソースの中の文字列を、出てくる順に集める。 */
export const collectStringLiterals = (program: Program): StringLiteral[] => {
  const literals: StringLiteral[] = [];

  new Visitor({
    Literal: ({ value, start, end }) => {
      if (typeof value === "string") {
        literals.push({ value, start, end });
      }
    },
    TemplateElement: ({ value, start, end }) => {
      if (value.cooked !== null) {
        literals.push({ value: value.cooked, start, end });
      }
    },
  }).visit(program);

  return literals;
};
