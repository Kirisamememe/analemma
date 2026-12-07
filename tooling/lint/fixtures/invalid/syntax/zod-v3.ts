import { z } from "zod";

const Roles = { Admin: "admin" } as const;

/** zod 3 の文字列・オブジェクト・enum の書き方。 */
export const legacySchema = z
  .object({
    id: z.string().uuid(),
    email: z.string().email(),
    url: z.string().url(),
    createdAt: z.string().datetime(),
    role: z.nativeEnum(Roles),
  })
  .strict();

/** zod 3 の passthrough と merge。 */
export const mergedSchema = z
  .object({ a: z.string() })
  .passthrough()
  .merge(z.object({ b: z.string() }));

/** strictObject・looseObject 起点の merge。 */
export const strictAndLooseMerge = [
  z.strictObject({ a: z.string() }).merge(z.object({ b: z.string() })),
  z.looseObject({ a: z.string() }).merge(z.object({ b: z.string() })),
];

const baseObject = z.object({ id: z.uuid() });
const baseString = z.string();

/** 同一ファイル内の変数経由での zod 3 呼び出し。 */
export const viaVariable = [
  baseObject.strict(),
  baseObject.merge(z.object({ name: z.string() })),
  baseString.email(),
];
