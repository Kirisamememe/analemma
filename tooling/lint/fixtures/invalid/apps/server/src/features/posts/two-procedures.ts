import { adminProcedures, publicProcedures } from "@/procedures";

/** 1つ目の procedure。 */
export const getPost = adminProcedures.posts.get.handler(() => ({
  ok: true,
}));

/** 2つ目の procedure。 */
export const listPosts = publicProcedures.posts.list.handler(() => []);
