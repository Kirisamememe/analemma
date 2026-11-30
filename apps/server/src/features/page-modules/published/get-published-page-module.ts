import { readPublishedImages } from "@/features/images/published/queries/published-images.query";
import { findContentImages } from "@/features/page-modules/published/find-content-images";
import { findPublishedPageModule } from "@/features/page-modules/published/queries/published-page-modules.query";
import { toPublishedPageModule } from "@/features/page-modules/published/to-published-page-module";
import { publicProcedures } from "@/procedures";

/** 公開しているページモジュールを、種類と slug で返す procedure。 */
export const getPublishedPageModule = publicProcedures.pageModules.get.handler(
  async ({ context, errors, input }) => {
    const row = await findPublishedPageModule(context.db, input);

    if (row === undefined) {
      throw errors.NOT_FOUND();
    }

    const references = findContentImages(row.fields, row.page.content);
    const ids = [...new Set(references.map(({ id }) => id))];

    const images =
      ids.length === 0 ? [] : await readPublishedImages(context.db, ids);

    return toPublishedPageModule(row, {
      images,
      origin: context.relyingParty.origin,
    });
  },
);
