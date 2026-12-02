import { findPageModule } from "@/features/page-modules/queries/page-modules.query";
import { toPageModuleDetail } from "@/features/page-modules/to-page-module-detail";
import { adminProcedures } from "@/procedures";

/** 公開しているかによらず、中身を含むページモジュールを返す procedure。 */
export const getPageModule = adminProcedures.pageModules.get.handler(
  async ({ context, errors, input }) => {
    const row = await findPageModule(context.db, input.id);

    if (row === undefined) {
      throw errors.NOT_FOUND();
    }

    return toPageModuleDetail(row);
  },
);
