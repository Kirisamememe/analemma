import { pageModuleContent } from "@analemma/contract";

import { readPublishedImages } from "@/features/images/published/queries/published-images.query";
import { readKindFields } from "@/features/kinds/read-kind-fields";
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

    const fields = readKindFields(row.fields);
    const content = pageModuleContent.parse(row.page.content);
    const ids = collectContentImageIds(fields, content);

    const images =
      ids.length === 0 ? [] : await readPublishedImages(context.db, ids);

    return toPublishedPageModule(
      { page: row.page, fields, content },
      { images, origin: context.relyingParty.origin },
    );
  },
);
