import { z } from "zod";

/** 本文の画像を出せないときに、代わりに出す画像の path と大きさ(px)。 */
export const MISSING_IMAGE = {
  path: "/media/missing-image.svg",
  width: 1200,
  height: 800,
} as const;

/** 公開サイトに返す、本文の画像を出せないときに代わりに出す画像。 */
export const publishedMissingImage = z.object({
  url: z.url({ protocol: /^https?$/v }).describe("画像の絶対 URL。"),
  width: z.int().positive().describe("幅(px)。"),
  height: z.int().positive().describe("高さ(px)。"),
});
