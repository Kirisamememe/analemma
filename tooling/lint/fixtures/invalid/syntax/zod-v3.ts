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
