import { readPublishedImages } from "@/features/images/published/queries/published-images.query";
import { readStoredFieldShapes } from "@/features/kinds/read-kind-fields";
import { collectContentImageIds } from "@/features/page-modules/published/content-images";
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

    const shapes = readStoredFieldShapes(row.fields);
    const ids = collectContentImageIds(shapes, row.page.content);

    const images =
      ids.length === 0 ? [] : await readPublishedImages(context.db, ids);

    return toPublishedPageModule(row, {
      images,
      origin: context.relyingParty.origin,
    });
  },
);
