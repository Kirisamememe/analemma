import type { ReactNode } from "react";

import { Cluster, Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import {
  Dialog,
  useFailureToast,
  useShowToast,
} from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { editTag, type TagEdit } from "@/features/tags/queries/manage-tags";
import { TagNameForm } from "@/features/tags/tag-name-form";
import { useTranslate } from "@/i18n/use-translate";
import { type Tag, invalidateTags } from "@/queries/tags-query";

const FAILURES = {
  NAME_TAKEN: "tagManager.duplicate",
  TAG_IN_USE: "tagManager.inUse",
  NOT_FOUND: "tagManager.gone",
} as const;

const SUCCEEDED = {
  create: "tagManager.added",
  rename: "tagManager.renamed",
  unpin: "tagManager.unpinned",
  delete: "tagManager.deleted",
} as const;

type Props = {
  /** 操作の種類と対象。 */
  edit: TagEdit;
  /** 現在登録されているタグ。 */
  tags: readonly Tag[];
  /** Dialog を開いているか。 */
  isOpen: boolean;
  /** Dialog を閉じる関数。 */
  onClose: () => void;
};

/** タグの作成・改名と、固定の解除・未使用タグの削除を確かめる Dialog。 */
export const EditTagDialog = ({
  edit,
  tags,
  isOpen,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const cache = useApiCache();
  const failure = useFailureToast();
  const showToast = useShowToast();

  const close = (): void => {
    failure.close();
    onClose();
  };

  const saving = useApiMutation({
    send: async (change: TagEdit) => editTag(api, change),
    onSuccess: async (result, change) => {
      await invalidateTags(cache);

      if (result._tag === "Succeeded") {
        close();
        showToast({
          tone: "success",
          message: t(SUCCEEDED[change.kind], { name: change.name }),
        });
      } else if (result.code === "NAME_TAKEN") {
        failure.show(t(FAILURES[result.code]));
      } else {
        close();
        showToast({ tone: "danger", message: t(FAILURES[result.code]) });
      }
    },
    onError: (change) => {
      void invalidateTags(cache);
      failure.show(
        t(
          change.kind === "unpin"
            ? "tagManager.pinFailed"
            : "tagManager.editFailed",
        ),
      );
    },
  });

  const save = (change: TagEdit): void => {
    failure.close();
    saving.mutate(change);
  };

  const isConfirm = edit.kind === "delete" || edit.kind === "unpin";

  const title =
    edit.kind === "delete"
      ? t("tagManager.deleteTitle", { name: edit.name })
      : edit.kind === "unpin"
        ? t("tagManager.unpinTitle", { name: edit.name })
        : t(edit.kind === "create" ? "tagManager.add" : "tagManager.rename");

  const confirmBody =
    edit.kind === "unpin"
      ? t("tagManager.unpinDescription")
      : t("tagManager.unused");

  const confirmLabel =
    edit.kind === "unpin"
      ? t("tagManager.confirmUnpin")
      : t("tagManager.confirmDelete");

  const confirmTone = edit.kind === "delete" ? "danger" : "primary";

  return (
    <Dialog
      isOpen={isOpen}
      isPending={saving.isPending}
      title={title}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      {isConfirm ? (
        <>
          <Text>{confirmBody}</Text>
          <Cluster gap={2} justify="end">
            <Button isDisabled={saving.isPending} onPress={close}>
              {t("imageDetail.cancel")}
            </Button>
            <Button
              tone={confirmTone}
              isPending={saving.isPending}
              pendingLabel={t("ui.pending")}
              onPress={() => {
                save(edit);
              }}
            >
              {confirmLabel}
            </Button>
          </Cluster>
        </>
      ) : (
        <TagNameForm
          edit={edit}
          tags={tags}
          isPending={saving.isPending}
          onClose={close}
          onSave={(name) => {
            save({ ...edit, name });
          }}
        />
      )}
    </Dialog>
  );
};
