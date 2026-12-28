import {
  collectContentReferences,
  pageModuleContent,
} from "@analemma/contract";

import { collectPublishedArticles } from "@/features/articles/published/queries/published-articles.query";
import { readKindFields } from "@/features/kinds/read-kind-fields";
import { findPublishedPageModule } from "@/features/published-page/queries/published-page-modules.query";
import { readPageMaterials } from "@/features/published-page/read-page-materials";
import { toPublishedPageModule } from "@/features/published-page/to-published-page-module";
import { publicProcedures } from "@/procedures";

/** 公開しているページモジュールを、種類と slug で返す procedure。 */
export const getPublishedPageModule = publicProcedures.pageModules.get.handler(
  async ({ context, errors, input }) => {
    const row = await findPublishedPageModule(context.db, input);

    if (row === undefined) {
      throw errors.NOT_FOUND();
    }

    const fields = readKindFields(row.fields);
    const content = pageModuleContent.parse(row.page.content);

    const { imageIds, collectionTagIds } = collectContentReferences(
      fields,
      content,
    );

    const materials = await readPageMaterials(context, {
      imageIds,
      collected: await collectPublishedArticles(context.db, collectionTagIds),
    });

    return toPublishedPageModule(
      { page: row.page, fields, content },
      materials,
    );
  },
);
