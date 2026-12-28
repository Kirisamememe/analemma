import { use } from "react";

import {
  type PageOperations,
  PageOperationsContext,
} from "../page-operations-context";

/** 編集の画面が持つ、ページモジュールの操作を返す。 */
export const usePageOperations = (): PageOperations => {
  const operations = use(PageOperationsContext);

  if (operations === null) {
    throw new Error("usePageOperations requires a PageOperationsProvider");
  }

  return operations;
};
