import { listPageModules as listPageModuleRows } from "@/features/page-modules/queries/page-modules.query";
import { toPageModuleSummary } from "@/features/page-modules/to-page-module-detail";
import { adminProcedures } from "@/procedures";

/** すべてのページモジュールを、作った順に返す procedure。 */
export const listPageModules = adminProcedures.pageModules.list.handler(
  async ({ context }) => ({
    pageModules: (await listPageModuleRows(context.db)).map((row) =>
      toPageModuleSummary(row),
    ),
  }),
);
