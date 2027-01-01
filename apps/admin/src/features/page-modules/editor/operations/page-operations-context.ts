import { createContext } from "react";

import type { ChangedField } from "../changes/logic/changes";

/** 情報の欄から始める、ページモジュールの操作。 */
export type PageOperations = {
  /** 公開と非公開の切り替えのリクエストを送信中か。 */
  readonly isPublishing: boolean;
  /** 公開と非公開を切り替えてよいかを尋ねる。 */
  readonly askPublication: () => void;
  /** 削除してよいかを尋ねる。 */
  readonly askDeletion: () => void;
  /** 選んだフィールドの前後の違いを見せる。 */
  readonly compareField: (change: ChangedField) => void;
  /** 選んだフィールドを保存した値に戻してよいかを尋ねる。 */
  readonly askReset: (change: ChangedField) => void;
};

/** 編集の画面が、情報の欄に渡す操作。 */
export const PageOperationsContext = createContext<PageOperations | null>(null);
