import { type ReactNode, useCallback, useRef, useState } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { useToast } from "@analemma/ui/primitives/overlays";

import { EditImageDialog } from "./edit/edit-image-dialog";
import { imageSaveKey } from "./queries/image-actions";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useIsApiMutationPending } from "@/api/server-state/pending-state";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { ViewerActionButton } from "@/features/images/ui/viewer/viewer-action-button";
import { useTranslate } from "@/i18n/use-translate";
import { imageQueryKey, loadImage } from "@/queries/image-query";

type Image = ApiOutputs["admin"]["images"]["get"];

/** 編集する画像に渡す値。 */
type Props = {
  /** 別の画像を取得していて操作できないか。 */
  isDisabled?: boolean;
  /** 編集する画像。 */
  image: Image;
};

type EditRequest = Pick<Image, "id">;

/** 押すとタイトル・説明・alt を編集する Dialog を開く。 */
export const EditImage = ({ image, isDisabled = false }: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const { refresh } = useApiCache();
  const toast = useToast();
  const failureToastId = toastId("image-edit-load", image.id);
  const [editing, setEditing] = useState<Image>();
  const [openingId, setOpeningId] = useState<string>();
  const request = useRef<EditRequest>(undefined);
  const id = image.id;
  const isSaving = useIsApiMutationPending(imageSaveKey(id));

  const attach = useCallback(
    (button: HTMLButtonElement | null) => {
      if (button === null || isDisabled || request.current?.id !== id) {
        request.current = undefined;
      }
    },
    [id, isDisabled],
  );

  if (editing !== undefined && (isDisabled || editing.id !== id)) {
    setEditing(undefined);
  }

  if (openingId !== undefined && (isDisabled || openingId !== id)) {
    setOpeningId(undefined);
  }

  const opening = useApiMutation({
    key: ["admin", "images", "edit", id],
    scope: `image:${id}`,
    send: (target: EditRequest) => loadImage(api, target.id),
    onSuccess: async (result, target) => {
      if (request.current !== target) return;

      request.current = undefined;

      if (result._tag === "Succeeded") setEditing(result.data);
      else {
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("imageDetail.gone"),
        });
        await refresh(imageQueryKey(target.id));
      }
    },
    onError: (target) => {
      if (request.current === target) {
        request.current = undefined;
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("imageDetail.loadFailed"),
        });
      }
    },
  });

  const open = (): void => {
    if (isDisabled) return;

    toast.close(failureToastId);
    const target = { id };
    setOpeningId(id);
    request.current = target;
    opening.mutate(target);
  };

  const close = (): void => {
    setEditing((current) => (current === editing ? undefined : current));
  };

  return (
    <>
      <ViewerActionButton
        pendingLabel={t("ui.pending")}
        isPending={
          isSaving || (opening.isPending && !isDisabled && openingId === id)
        }
        ref={attach}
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
