import { checkContent } from "@/features/kinds/check-content";
import { lockKindFieldsForShare } from "@/features/kinds/queries/kinds.query";
import { readKindFields } from "@/features/kinds/read-kind-fields";
import { lockPageModule } from "@/features/page-modules/editing/queries/lock-page-module.query";
import { savePageModule } from "@/features/page-modules/editing/queries/save-page-module.query";
import { toPageModuleDetail } from "@/features/page-modules/to-page-module-detail";
import { adminProcedures } from "@/procedures";

/** 書き換えるページモジュールが無いこと。 */
type MissingPage = {
  /** どの結果か。 */
  readonly _tag: "Missing";
};

const MISSING: MissingPage = { _tag: "Missing" };

/** ページモジュールのタイトル・slug・中身を書き換える procedure。 */
export const updatePageModule = adminProcedures.pageModules.update.handler(
  async ({ context, errors, input }) => {
    const result = await context.db.transaction(async (tx) => {
      const page = await lockPageModule(tx, input.id);

      if (page === undefined) {
        return MISSING;
      }

      const locked = await lockKindFieldsForShare(tx, page.kind);

      if (locked === undefined) {
        throw new Error("ページモジュールの種類の行が無い");
      }

      const checked = checkContent({
        fields: readKindFields(locked.fields),
        content: input.content,
      });

      if (checked._tag === "Invalid") {
        return checked;
      }

      return savePageModule(tx, {
        id: page.id,
        kind: page.kind,
        slug: input.slug,
        title: input.title,
        content: checked.content,
        now: context.clock.now(),
      });
    });

    switch (result._tag) {
      case "Missing":
        throw errors.NOT_FOUND();
      case "Invalid":
        throw errors.INVALID_CONTENT({ data: { issues: result.issues } });
      case "SlugTaken":
        throw errors.SLUG_TAKEN();
      case "Saved":
        context.logger.write({
          level: "info",
          message: "ページモジュールを書き換えた",
          details: { pageModuleId: result.row.id },
        });

        return toPageModuleDetail(result.row);
    }
  },
);
