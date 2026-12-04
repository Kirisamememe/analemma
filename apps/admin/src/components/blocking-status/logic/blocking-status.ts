/** 画面全体の操作を止めて Dialog に出す状態。 */
export type BlockingStatus =
  | {
      /** 進行中。 */
      readonly status: "pending";
      /** Dialog に出す見出し。 */
      readonly title: string;
    }
  | {
      /** 完了。 */
      readonly status: "success";
      /** Dialog に出す見出し。 */
      readonly title: string;
      /** 次の1回の画面遷移をまたいで表示を残すか。 */
      readonly keepAcrossNextNavigation?: boolean | undefined;
      /** 閉じた後に呼ぶ処理。 */
      readonly onClose?: (() => void) | undefined;
    };

/** 画面を移った後の表示状態を決める。 */
export const statusAfterNavigation = (
  current: BlockingStatus | undefined,
): BlockingStatus | undefined => {
  if (current === undefined) return undefined;

  if (
    current.status === "success" &&
    current.keepAcrossNextNavigation === true
  ) {
    return {
      status: "success",
      title: current.title,
      onClose: current.onClose,
    };
  }

  return undefined;
};
