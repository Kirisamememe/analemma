import { listPublishedPageModules as listPublishedRows } from "@/features/page-modules/published/queries/published-page-modules.query";
import { toPublishedSummary } from "@/features/page-modules/published/to-published-page-module";
import { publicProcedures } from "@/procedures";

/** 公開しているページモジュールの一覧を、作った順に返す procedure。 */
export const listPublishedPageModules =
  publicProcedures.fixedPages.list.handler(async ({ context, input }) => ({
    pages: (await listPublishedRows(context.db, input.kind)).map((row) =>
      toPublishedSummary(row),
    ),
  }));
