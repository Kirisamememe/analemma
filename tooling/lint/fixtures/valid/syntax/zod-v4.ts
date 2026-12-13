import { z } from "zod";

const builder = {
  email: (value: string) => value,
  url: (value: string) => value,
  strict: () => "ok",
};

/** zod 4 のスキーマと、zod 以外の同名メソッド。 */
export const validSchema = z.strictObject({
  id: z.uuid(),
  email: z.email(),
  url: z.url(),
  createdAt: z.iso.datetime({ offset: true }),
  role: z.enum(["admin", "editor"]),
});

/** zod 以外のメソッド呼び出し。 */
export const nonZodValue = [
  builder.email("a@example.com"),
  builder.url("https://example.com"),
  builder.strict(),
];
