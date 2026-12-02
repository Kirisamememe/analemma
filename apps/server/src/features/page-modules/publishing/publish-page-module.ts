import { setPublished } from "@/features/page-modules/publishing/queries/set-published.query";
import { toPageModuleSummary } from "@/features/page-modules/to-page-module-detail";
import { adminProcedures } from "@/procedures";

/** ページモジュールを公開する procedure。 */
export const publishPageModule = adminProcedures.pageModules.publish.handler(
  async ({ context, errors, input }) => {
    const row = await setPublished(context.db, {
      id: input.id,
      published: true,
      now: context.clock.now(),
    });

    if (row === undefined) {
      throw errors.NOT_FOUND();
    }

    context.logger.write({
      level: "info",
      message: "ページモジュールを公開した",
      details: { pageModuleId: row.id },
    });

    return toPageModuleSummary(row);
  },
);
