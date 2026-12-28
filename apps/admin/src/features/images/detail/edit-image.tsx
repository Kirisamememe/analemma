import { type ReactNode, useState } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { useToast } from "@analemma/ui/primitives/overlays";

import { EditImageDialog } from "./edit/edit-image-dialog";
import { useImageCache } from "./hooks/use-image-cache";
import { imageSaveKey } from "./queries/image-actions";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useIsApiMutationPending } from "@/api/server-state/pending-state";
import { useApiMutation } from "@/api/server-state/server-state";
import { ViewerActionButton } from "@/features/images/ui/viewer/viewer-action-button";
import { useTranslate } from "@/i18n/use-translate";
import { loadImage } from "@/queries/image-query";

type Image = ApiOutputs["admin"]["images"]["get"];

/** 編集する画像に渡す値。 */
type Props = {
  /** 別の画像を取得していて操作できないか。 */
  isDisabled?: boolean;
  /** 編集する画像。 */
  image: Image;
};

/** 押すとタイトル・説明・alt を編集する Dialog を開く。 */
export const EditImage = ({ image, isDisabled = false }: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const cache = useImageCache();
  const toast = useToast();
  const failureToastId = `image-edit-load:${image.id}`;
  const [editing, setEditing] = useState<Image>();
  const id = image.id;
  const editableId = isDisabled ? undefined : id;
  const isSaving = useIsApiMutationPending(imageSaveKey(id));

  if (editing !== undefined && editing.id !== editableId) {
    setEditing(undefined);
  }

  const opening = useApiMutation({
    key: ["admin", "images", "edit", editableId],
    scope: `image:${id}`,
    send: (target: string) => loadImage(api, target),
  });

  const open = (): void => {
    if (isDisabled) return;

    const fail = (message: string): void => {
      toast.show({ id: failureToastId, tone: "danger", message });
    };

    toast.close(failureToastId);
    opening.mutate(id, {
      onSuccess: (result) => {
        if (result._tag === "Succeeded") {
          setEditing(result.data);
        } else {
          fail(t("imageDetail.gone"));
          void cache.replaceImage(id, result);
        }
      },
      onError: () => {
        fail(t("imageDetail.loadFailed"));
      },
    });
  };

  const close = (): void => {
    setEditing((current) => (current === editing ? undefined : current));
  };

  return (
    <>
      <ViewerActionButton
        pendingLabel={t("ui.pending")}
        isPending={isSaving || opening.isPending}
        onPress={open}
      >
        <Icon name="pencil" />
        {t("imageDetail.edit")}
      </ViewerActionButton>
      {editing !== undefined && (
        <EditImageDialog key={editing.id} image={editing} onClose={close} />
      )}
    </>
  );
};
