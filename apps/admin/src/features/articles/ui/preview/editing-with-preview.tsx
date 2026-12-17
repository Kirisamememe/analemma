import type { ReactNode } from "react";

import { ZStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

/** 編集の画面とプレビューを重ねる箱に渡す値。 */
type Props = {
  /** 編集の画面。 */
  editing: ReactNode;
  /** プレビュー(閉じていれば undefined)。 */
  preview: ReactNode | undefined;
};

/** プレビューを出している間、編集の画面を外さずに、大きさを保ったまま見えなくして重ねる箱。 */
export const EditingWithPreview = ({ editing, preview }: Props): ReactNode => (
  <ZStack className="h-full grid-cols-1 grid-rows-1">
    <div
      className={merge("h-full min-h-0", preview !== undefined && "opacity-0")}
      inert={preview !== undefined}
    >
      {editing}
    </div>
    {preview}
  </ZStack>
);
