import { collectPublishedArticles } from "@/features/articles/published/queries/published-articles.query";
import { readPageMaterials } from "@/features/published-page/read-page-materials";
import { toPublishedValues } from "@/features/published-page/to-published-values";
import { adminProcedures } from "@/procedures";

const SHOWN_ARTICLES = 3;

/** 中身が指す ID を、公開サイトが受け取る値で返す procedure(記事は初めの数件と件数)。 */
export const getPublishedValues =
  adminProcedures.pageModules.publishedValues.handler(
    async ({ context, input: { imageIds, tagIds } }) => {
      const collected = await collectPublishedArticles(context.db, tagIds);
      const byTag = Map.groupBy(collected, ({ tagId }) => tagId);

      const materials = await readPageMaterials(context, {
        imageIds,
        collected: [...byTag.values()].flatMap((articles) =>
          articles.slice(0, SHOWN_ARTICLES),
        ),
      });

      const values = toPublishedValues(materials);

      return {
        images: Object.fromEntries(
          imageIds.map((id) => [id, values.image(id)]),
        ),
        collections: Object.fromEntries(
          tagIds.map((id) => [
            id,
            {
              articles: values.articleCollection(id),
              total: byTag.get(id)?.length ?? 0,
            },
          ]),
        ),
      };
    },
  );
