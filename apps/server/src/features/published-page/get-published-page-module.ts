import { pageModuleContent } from "@analemma/contract";

import { readListedIn } from "@/features/articles/published/queries/listed-in.query";
import { collectPublishedArticles } from "@/features/articles/published/queries/published-articles.query";
import { readPublishedImages } from "@/features/images/published/queries/published-images.query";
import { collectContentReferences } from "@/features/kinds/content-references";
import { readKindFields } from "@/features/kinds/read-kind-fields";
import { findPublishedPageModule } from "@/features/published-page/queries/published-page-modules.query";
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
    const references = collectContentReferences(fields, content);

    const collected = await collectPublishedArticles(
      context.db,
      references.collectionTagIds,
    );

    const listedIn = await readListedIn(context.db, [
      ...new Set(collected.map(({ article }) => article.id)),
    ]);

    const imageIds = [
      ...new Set([
        ...references.imageIds,
        ...collected.flatMap(({ article }) => article.coverImageId ?? []),
      ]),
    ];

    const images =
      imageIds.length === 0
        ? []
        : await readPublishedImages(context.db, imageIds);

    return toPublishedPageModule(
      { page: row.page, fields, content },
      { collected, listedIn, images, origin: context.relyingParty.origin },
    );
  },
);
