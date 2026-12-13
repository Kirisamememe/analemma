import { adminProcedures } from "@/procedures";

/** 1つのファイルに procedure を1つだけ置く例。 */
export const getPost = adminProcedures.posts.get.handler(() => ({
  ok: true,
}));
