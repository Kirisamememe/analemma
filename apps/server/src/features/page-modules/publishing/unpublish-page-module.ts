import { setPublished } from "@/features/page-modules/publishing/queries/set-published.query";
import { toPageModuleSummary } from "@/features/page-modules/to-page-module-detail";
import { adminProcedures } from "@/procedures";

/** ページモジュールを非公開に戻す procedure。 */
export const unpublishPageModule =
  adminProcedures.pageModules.unpublish.handler(
    async ({ context, errors, input }) => {
      const row = await setPublished(context.db, {
        id: input.id,
        published: false,
        now: context.clock.now(),
      });

      if (row === undefined) {
        throw errors.NOT_FOUND();
      }

      context.logger.write({
        level: "info",
        message: "ページモジュールを非公開に戻した",
        details: { pageModuleId: row.id },
      });

      return toPageModuleSummary(row);
    },
  );
