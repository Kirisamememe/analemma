import type { ApiOutputs } from "@/api/api-types";

type Page = ApiOutputs["admin"]["pageModules"]["get"];

/** ページモジュールのフォームに渡す値。 */
export type PageModuleEditorProps = {
  /** 種類の定義。 */
  kind: ApiOutputs["admin"]["kinds"]["get"];
  /** 保存できたときに呼ぶ関数。 */
  onSaved: (page: Page) => void;
  /** 固定タグを管理する画面の行き先。 */
  manageTagsHref: string;
  /** 種類を選んで開いたか(focus の行き先が無ければ slug に移す)。 */
  picked?: boolean | undefined;
} & (
  | {
      /** 編集するページモジュール(作成では無し)。 */
      page?: undefined;
      /** 削除できたときに呼ぶ関数(作成では無し)。 */
      onDeleted?: undefined;
      /** 種類を選び直すときに呼ぶ関数。 */
      onChooseAgain: () => void;
    }
  | {
      /** 編集するページモジュール。 */
      page: Page;
      /** 削除できたときに呼ぶ関数。 */
      onDeleted: () => void;
      /** 種類を選び直すときに呼ぶ関数(編集では無し)。 */
      onChooseAgain?: undefined;
    }
);
