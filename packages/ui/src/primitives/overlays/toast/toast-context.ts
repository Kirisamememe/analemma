import { createContext } from "react";

/** Toast に出す知らせ。 */
export type ToastMessage = {
  /** 差し替えや手動クローズの対象を識別する ID。 */
  readonly id?: string | undefined;
  /** 知らせの用途。 */
  readonly tone: "success" | "danger";
  /** 訳した文。 */
  readonly message: string;
  /** 自動で閉じるまでの時間(ms、`null` は自動で閉じない)。 */
  readonly duration?: number | null | undefined;
};

/** 一括クローズの対象を絞る条件。 */
export type ToastFilter = {
  /** 閉じる知らせの用途。 */
  readonly tone?: ToastMessage["tone"] | undefined;
};

/** 出した Toast を閉じる関数。 */
type CloseToast = () => void;

/** Toast の表示とクローズを行う操作。 */
export type ToastController = {
  /** 知らせを Toast に出す関数。 */
  readonly show: (message: ToastMessage) => CloseToast;
  /** 指定した ID の Toast を閉じる関数。 */
  readonly close: (id: string) => void;
  /** 表示中の Toast をまとめて閉じる関数。 */
  readonly closeAll: (filter?: ToastFilter) => void;
};

export const ToastContext = createContext<ToastController | undefined>(
  undefined,
);
