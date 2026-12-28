import { collectPublishedArticles } from "@/features/articles/published/queries/published-articles.query";
import { readPageMaterials } from "@/features/published-page/read-page-materials";
import { toPublishedValues } from "@/features/published-page/to-published-values";
import { adminProcedures } from "@/procedures";

/** 中身が指す ID を、公開サイトが受け取る値で返す procedure。 */
export const getPublishedValues =
  adminProcedures.pageModules.publishedValues.handler(
    async ({ context, input: { imageIds, tagIds } }) => {
      const materials = await readPageMaterials(context, {
        imageIds,
        collected: await collectPublishedArticles(context.db, tagIds),
      });

      const values = toPublishedValues(materials);

      return {
        images: Object.fromEntries(
          imageIds.map((id) => [id, values.image(id)]),
        ),
        collections: Object.fromEntries(
          tagIds.map((id) => [id, values.articleCollection(id)]),
        ),
      };
    },
  );
