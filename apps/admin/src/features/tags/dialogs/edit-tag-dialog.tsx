import type { ReactNode } from "react";

import { Dialog, useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { TagNameForm } from "@/features/tags/dialogs/tag-name-form";
import {
  editTag,
  refreshTags,
  type TagEdit,
} from "@/features/tags/queries/manage-tags";
import { useTranslate } from "@/i18n/use-translate";
import type { Tag } from "@/queries/tags-query";

const FAILURES = {
  NAME_TAKEN: "tagManager.duplicate",
  TAG_IN_USE: "tagManager.inUse",
  NOT_FOUND: "tagManager.gone",
} as const;

const SUCCEEDED = {
  create: "tagManager.added",
  rename: "tagManager.renamed",
  delete: "tagManager.deleted",
} as const;

type Props = {
  /** どの操作か(作成・名前の変更・削除)と、対象のタグ。 */
  edit: TagEdit;
  /** 現在登録されているタグ。 */
  tags: readonly Tag[];
  /** Dialog を開いているか。 */
  isOpen: boolean;
  /** Dialog を閉じる関数。 */
  onClose: () => void;
};

const FAILURE_TOAST_ID = "edit-tag";

/** タグの作成・改名と、未使用タグの削除を確かめる Dialog。 */
export const EditTagDialog = ({
  edit,
  tags,
  isOpen,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const cache = useApiCache();
  const toast = useToast();

  const close = (): void => {
    toast.close(FAILURE_TOAST_ID);
    onClose();
  };

  const saving = useApiMutation({
    send: async (change: TagEdit) => editTag(api, change),
    onSuccess: async (result, change) => {
      await refreshTags(cache);

      if (result._tag === "Succeeded") {
        close();
        toast.show({
          tone: "success",
          message: t(SUCCEEDED[change.kind], { name: change.name }),
        });
      } else if (result.code === "NAME_TAKEN") {
        toast.show({
          id: FAILURE_TOAST_ID,
          tone: "danger",
          message: t(FAILURES[result.code]),
        });
      } else {
        close();
        toast.show({ tone: "danger", message: t(FAILURES[result.code]) });
      }
    },
    onError: () => {
      void refreshTags(cache);
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t("tagManager.editFailed"),
      });
    },
  });

  const save = (change: TagEdit): void => {
    toast.close(FAILURE_TOAST_ID);
    saving.mutate(change);
  };

  if (edit.kind === "delete") {
    return (
      <ConfirmDialog
        confirmLabel={t("tagManager.confirmDelete")}
        description={t("tagManager.unused")}
        isOpen={isOpen}
        isPending={saving.isPending}
        onCancel={close}
        onConfirm={() => {
          save(edit);
        }}
        title={t("tagManager.deleteTitle", { name: edit.name })}
      />
    );
  }

  return (
    <Dialog
      isOpen={isOpen}
      isPending={saving.isPending}
      title={t(edit.kind === "create" ? "tagManager.add" : "tagManager.rename")}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <TagNameForm
        edit={edit}
        tags={tags}
        isPending={saving.isPending}
        onClose={close}
        onSave={(name) => {
          save({ ...edit, name });
        }}
      />
    </Dialog>
  );
};
