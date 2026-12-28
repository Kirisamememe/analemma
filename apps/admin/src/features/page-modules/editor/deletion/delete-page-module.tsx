import { type ReactNode, useRef } from "react";

import { DeleteButton } from "../../ui/editor/delete-button";
import { DeletionDialog } from "./deletion-dialog";
import {
  type PageDeletionOptions,
  usePageDeletion,
} from "./hooks/use-page-deletion";

/** ページモジュールを削除するボタンに渡す値。 */
type Props = Omit<PageDeletionOptions, "screen"> & {
  /** 削除のボタンを押せないか。 */
  isDisabled: boolean;
};

/** 種類の定義を読めない画面に置く、確かめてからページモジュールを削除するボタン。 */
export const DeletePageModule = ({
  page,
  onDeleted,
  isDisabled,
}: Props): ReactNode => {
  const button = useRef<HTMLButtonElement>(null);
  const deletion = usePageDeletion({ page, screen: button, onDeleted });

  return (
    <>
      <DeleteButton
        isDisabled={isDisabled}
        onPress={deletion.ask}
        ref={button}
      />
      <DeletionDialog deletion={deletion} title={page.title} />
    </>
  );
};
