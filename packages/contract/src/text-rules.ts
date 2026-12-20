import type { z } from "zod";

/** 文字列に使える文字の決まりと、合わないときの文言。 */
export type TextRule = {
  /** 使える文字だけからなる文字列に合う正規表現。 */
  readonly pattern: RegExp;
  /** 合わないときの文言。 */
  readonly error: string;
};

/** 1行の文字列の決まり(改行と制御文字を使えない)。 */
export const SINGLE_LINE: TextRule = {
  pattern: /^\P{Cc}*$/v,
  error: "改行と制御文字は使えない",
};

/** 複数行の文字列の決まり(改行とタブのほかの制御文字を使えない)。 */
export const MULTI_LINE: TextRule = {
  pattern: /^[\P{Cc}\t\n\r]*$/v,
  error: "改行とタブを除く制御文字は使えない",
};

/** kebab-case の決まり(英小文字・数字と、間のハイフン)。 */
export const KEBAB_CASE: TextRule = {
  pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/v,
  error: "英小文字・数字・ハイフンで書く",
};

const isWellFormed = (value: string): boolean => value.isWellFormed();

/** 文字列のスキーマに、決まりに合うかの検査を足す。 */
export const matchRule = (
  schema: z.ZodString,
  { error, pattern }: TextRule,
): z.ZodString => schema.regex(pattern, { error });

/** 文字列のスキーマに、決まりに合うかと、対になっていないサロゲートを含まないかの検査を足す。 */
export const checkText = (schema: z.ZodString, rule: TextRule): z.ZodString =>
  matchRule(schema, rule).refine(isWellFormed, {
    error: "対になっていないサロゲートは使えない",
  });
