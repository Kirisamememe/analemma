import { checkContent } from "@/features/kinds/check-content";
import { lockKindFieldsForShare } from "@/features/kinds/queries/kinds.query";
import { readKindFields } from "@/features/kinds/read-kind-fields";
import { savePageModule } from "@/features/page-modules/editing/queries/save-page-module.query";
import { toPageModuleDetail } from "@/features/page-modules/to-page-module-detail";
import { adminProcedures } from "@/procedures";

/** 選んだ種類が無いこと。 */
type UnknownKind = {
  /** どの結果か。 */
  readonly _tag: "UnknownKind";
};

const UNKNOWN_KIND: UnknownKind = { _tag: "UnknownKind" };

/** 種類を選んで、公開していないページモジュールを作る procedure。 */
export const createPageModule = adminProcedures.pageModules.create.handler(
  async ({ context, errors, input }) => {
    const result = await context.db.transaction(async (tx) => {
      const locked = await lockKindFieldsForShare(tx, input.kind);

      if (locked === undefined) {
        return UNKNOWN_KIND;
      }

      const checked = checkContent({
        fields: readKindFields(locked.fields),
        content: input.content,
      });

      if (checked._tag === "Invalid") {
        return checked;
      }

      return savePageModule(tx, {
        id: undefined,
        kind: input.kind,
        slug: input.slug,
        title: input.title,
        content: checked.content,
        now: context.clock.now(),
      });
    });

    switch (result._tag) {
      case "UnknownKind":
        throw errors.UNKNOWN_KIND();
      case "Invalid":
        throw errors.INVALID_CONTENT({ data: { issues: result.issues } });
      case "SlugTaken":
        throw errors.SLUG_TAKEN();
      case "Saved":
        context.logger.write({
          level: "info",
          message: "ページモジュールを作った",
          details: { pageModuleId: result.row.id, kind: result.row.kind },
        });

        return toPageModuleDetail(result.row);
    }
  },
);
