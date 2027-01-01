import { z } from "zod";

import { checkText, MULTI_LINE, SINGLE_LINE } from "../text-rules";

/** repeat のフィールドに並べられる要素の数の上限。 */
export const REPEAT_MAX_ITEMS = 100;

/** テキストのフィールドの値。 */
export const textValue = checkText(z.string().min(1).max(1000), SINGLE_LINE);

/** 長いテキストのフィールドの値。 */
export const longTextValue = checkText(
  z.string().min(1).max(100_000),
  MULTI_LINE,
);

/** 数値のフィールドの値。 */
export const numberValue = z.number();

/** 真偽値のフィールドの値。 */
export const booleanValue = z.boolean();

/** 日付のフィールドの値(`YYYY-MM-DD`)。 */
export const dateValue = z.iso.date();

/** URL のフィールドの値(http か https)。 */
export const urlValue = checkText(z.string().max(2000), SINGLE_LINE).pipe(
  z.url({ protocol: /^https?$/v }),
);
