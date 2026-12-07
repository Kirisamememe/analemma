import { adminProcedures, publicProcedures } from "@/procedures";

const noop = () => undefined;

/** 1つ目の procedure。 */
export const getPost = adminProcedures.posts.get.handler(() => ({
  ok: true,
}));

/** 2つ目の procedure。 */
export const listPosts = publicProcedures.posts.list.handler(() => []);

/** .use() を挟んだ3つ目の procedure。 */
export const deletePost = adminProcedures.posts.delete
  .use(noop)
  .handler(() => undefined);
