import { z } from "zod";

import { checkText, MULTI_LINE, SINGLE_LINE } from "../text-rules";

/** repeat の項目に並べられる要素の数の上限。 */
export const REPEAT_MAX_ITEMS = 100;

/** テキストの項目の値。 */
export const textValue = checkText(z.string().min(1).max(1000), SINGLE_LINE);

/** 長いテキストの項目の値。 */
export const longTextValue = checkText(
  z.string().min(1).max(100_000),
  MULTI_LINE,
);

/** 数値の項目の値。 */
export const numberValue = z.number();

/** 真偽値の項目の値。 */
export const booleanValue = z.boolean();

/** 日付の項目の値(`YYYY-MM-DD`)。 */
export const dateValue = z.iso.date();

/** URL の項目の値(http か https)。 */
export const urlValue = checkText(z.string().max(2000), SINGLE_LINE).pipe(
  z.url({ protocol: /^https?$/v }),
);
