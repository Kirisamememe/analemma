import { type ReactNode, useState } from "react";

import { usePublication } from "../../publication/hooks/use-publication";
import { PublicationDialog } from "../../publication/publication-dialog";
import type { PageModuleSummary } from "../../queries/page-modules-query";
import { DeletionDialog } from "../deletion/deletion-dialog";
import {
  type PageDeletionOptions,
  usePageDeletion,
} from "../deletion/hooks/use-page-deletion";
import type { ChangeTracker } from "../hooks/use-change-tracker";
import { ChangedFieldDialogs, type OpenedField } from "./changed-field-dialogs";
import {
  type PageOperations,
  PageOperationsContext,
} from "./page-operations-context";

/** ページモジュールの操作に渡す値。 */
type Props = Pick<PageDeletionOptions, "screen" | "onDeleted"> & {
  /** 編集するページモジュール。 */
  page: Pick<PageModuleSummary, "id" | "title" | "published">;
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** フィールドを保存した値に戻す関数。 */
  onReset: (name: string) => void;
  /** 編集の画面。 */
  children: ReactNode;
};

/** 公開・削除の送信状態と、公開・削除・リセットの確認の Dialog を、編集の画面を開いている間保持する。 */
export const PageOperationsProvider = ({
  page,
  screen,
  changes,
  onDeleted,
  onReset,
  children,
}: Props): ReactNode => {
  const publication = usePublication(page);
  const deletion = usePageDeletion({ page, screen, onDeleted });
  const [opened, setOpened] = useState<OpenedField>();

  const openField =
    (action: OpenedField["action"]): PageOperations["compareField"] =>
    (change) => {
      setOpened({ action, isOpen: true, change, pair: changes.getPair() });
    };

  return (
    <PageOperationsContext
      value={{
        isPublishing: publication.isPending,
        askPublication: publication.ask,
        askDeletion: deletion.ask,
        compareField: openField("Compare"),
        askReset: openField("Reset"),
      }}
    >
      {children}
      <PublicationDialog publication={publication} title={page.title} />
      <DeletionDialog deletion={deletion} title={page.title} />
      {opened !== undefined && (
        <ChangedFieldDialogs
          onClose={() => {
            setOpened({ ...opened, isOpen: false }); // 閉じ終えるまで中身を残す
          }}
          onReset={onReset}
          opened={opened}
        />
      )}
    </PageOperationsContext>
  );
};
