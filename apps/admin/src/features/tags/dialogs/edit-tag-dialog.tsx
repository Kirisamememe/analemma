import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog, useToast } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { TagNameForm } from "@/features/tags/dialogs/tag-name-form";
import { editTag, type TagEdit } from "@/features/tags/queries/manage-tags";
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

const FAILURE_TOAST_ID = toastId("edit-tag");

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
      await invalidateTags(cache);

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
      void invalidateTags(cache);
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

  const title =
    edit.kind === "delete"
      ? t("tagManager.deleteTitle", { name: edit.name })
      : t(edit.kind === "create" ? "tagManager.add" : "tagManager.rename");

  return (
    <Dialog
      isOpen={isOpen}
      isPending={saving.isPending}
      title={title}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      {edit.kind === "delete" ? (
        <>
          <Text>{t("tagManager.unused")}</Text>
          <HStack gap={2} justify="end">
            <Button isDisabled={saving.isPending} onPress={close}>
              {t("imageDetail.cancel")}
            </Button>
            <Button
              tone="danger"
              isPending={saving.isPending}
              pendingLabel={t("ui.pending")}
              onPress={() => {
                save(edit);
              }}
            >
              {t("tagManager.confirmDelete")}
            </Button>
          </HStack>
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
