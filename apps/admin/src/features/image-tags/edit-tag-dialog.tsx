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
import {
  editImageTag,
  type TagEdit,
} from "@/features/image-tags/queries/manage-image-tags";
import { TagNameForm } from "@/features/image-tags/tag-name-form";
import { useTranslate } from "@/i18n/use-translate";
import { type ImageTag, invalidateImageTags } from "@/queries/image-tags-query";

const FAILURES = {
  NAME_TAKEN: "tagManager.duplicate",
  TAG_IN_USE: "tagManager.inUse",
  NOT_FOUND: "tagManager.gone",
} as const;

type Props = {
  /** 操作の種類と対象。 */
  edit: TagEdit;
  /** 現在登録されているタグ。 */
  tags: readonly ImageTag[];
  /** Dialog を開いているか。 */
  isOpen: boolean;
  /** Dialog を閉じる関数。 */
  onClose: () => void;
};

/** タグを作成し、名前を変え、または未使用のタグの削除を確かめる Dialog。 */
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
    send: async (change: TagEdit) => editImageTag(api, change),
    onSuccess: async (result) => {
      await invalidateImageTags(cache);

      if (result._tag === "Succeeded") {
        close();
      } else if (result.code === "NAME_TAKEN") {
        failure.show(t(FAILURES[result.code]));
      } else {
        close();
        showToast({ tone: "danger", message: t(FAILURES[result.code]) });
      }
    },
    onError: () => {
      void invalidateImageTags(cache);
      failure.show(t("tagManager.editFailed"));
    },
  });

  const save = (change: TagEdit): void => {
    failure.close();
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
          <Cluster gap={2} justify="end">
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
