import { deletePageModule as deletePageModuleRow } from "@/features/page-modules/editing/queries/delete-page-module.query";
import { adminProcedures } from "@/procedures";

/** ページモジュールを削除する procedure。 */
export const deletePageModule = adminProcedures.pageModules.delete.handler(
  async ({ context, errors, input }) => {
    if (!(await deletePageModuleRow(context.db, input.id))) {
      throw errors.NOT_FOUND();
    }

    context.logger.write({
      level: "info",
      message: "ページモジュールを削除した",
      details: { pageModuleId: input.id },
    });
  },
);
