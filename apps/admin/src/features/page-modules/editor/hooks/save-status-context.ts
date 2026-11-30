import { createContext } from "react";

/** ページモジュールの保存中と、作成・更新が終わったときの表示。 */
export type SaveStatus = "pending" | "created" | "saved" | undefined;

export const SaveStatusContext = createContext<(status: SaveStatus) => void>(
  () => {
    throw new Error("ページモジュールの保存状態を扱う Provider がありません。");
  },
);
