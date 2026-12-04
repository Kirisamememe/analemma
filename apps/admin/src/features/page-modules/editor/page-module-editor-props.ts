import type { ApiOutputs } from "@/api/api-types";
import type { QueryRetry } from "@/api/server-state/server-state";

type Page = ApiOutputs["admin"]["pageModules"]["get"];

/** ページモジュールのフォームに渡す値。 */
export type PageModuleEditorProps = {
  /** 種類の定義。 */
  kind: ApiOutputs["admin"]["kinds"]["get"];
  /** 取得済みの定義の更新をやり直す操作。 */
  refreshFailure?: QueryRetry | undefined;
  /** 保存できたときに呼ぶ関数。 */
  onSaved: (page: Page) => void;
  /** 種類を選んで開いたか(focus の行き先が無ければ slug に移す)。 */
  picked?: boolean | undefined;
} & (
  | {
      /** 編集するページモジュール(作成では無し)。 */
      page?: undefined;
      /** 削除できたときに呼ぶ関数(作成では無し)。 */
      onDeleted?: undefined;
    }
  | {
      /** 編集するページモジュール。 */
      page: Page;
      /** 削除できたときに呼ぶ関数。 */
      onDeleted: () => void;
    }
);
