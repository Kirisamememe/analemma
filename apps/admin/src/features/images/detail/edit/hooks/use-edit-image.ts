import { useState } from "react";

import { useToast } from "@analemma/ui/primitives/overlays";

import {
  hasUnsavedChanges,
  isValidImageText,
  toImageText,
} from "../../logic/image-text";
import { mergeImageChange } from "../../logic/merge-image-change";
import { imageSaveKey, saveImage } from "../../queries/image-actions";
import { IMAGE_NEIGHBORS_QUERY_KEY } from "../../queries/image-neighbors-query";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { useLeaveConfirmation } from "@/api/use-leave-confirmation";
import { checkAfterSubmit, useAppForm } from "@/components/forms";
import { removeImageFromLists } from "@/features/images/queries/image-changes";
import { type MessageKey, useTranslate } from "@/i18n/use-translate";
import { imageQueryKey, type LoadedImage } from "@/queries/image-query";
import {
  FILTERED_IMAGES_KEY,
  IMAGES_QUERY_KEY,
  updateImagePage,
} from "@/queries/images-query";

const INVALID: Readonly<Record<"title" | "description" | "alt", MessageKey>> = {
  title: "imageDetail.invalidTitle",
  description: "imageDetail.invalidDescription",
  alt: "imageDetail.invalidAlt",
};

/** 画像のタイトル・説明・alt を編集する Dialog に渡す値。 */
export type EditImageDialogProps = {
  /** 編集する画像。 */
  image: ApiOutputs["admin"]["images"]["get"];
  /** 閉じる関数。 */
  onClose: () => void;
};

/** 画像のタイトル・説明・alt の入力と保存と、閉じる前と離れる前の確かめを持つ。 */
export const useEditImage = ({ image, onClose }: EditImageDialogProps) => {
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `image-edit-save:${image.id}`;
  const { refresh, update, updatePages } = useApiCache();
  const { api } = useAppContext();

  const [confirmClose, setConfirmClose] = useState(false);
  const initial = toImageText(image);

  const close = (): void => {
    toast.close(failureToastId);
    onClose();
  };

  const saving = useApiMutation({
    key: imageSaveKey(image.id),
    scope: `image:${image.id}`,
    send: async (values: ReturnType<typeof toImageText>) => ({
      id: image.id,
      result: await saveImage(api, { id: image.id, values }),
    }),
    onSuccess: async ({ result, id }) => {
      if (result._tag === "Saved") {
        const apply = mergeImageChange(result.image, "text");
        await Promise.all([
          update<LoadedImage>(imageQueryKey(result.image.id), (current) =>
            current._tag === "Succeeded"
              ? { ...current, data: apply(current.data) }
              : current,
          ),
          updatePages(
            { prefix: IMAGES_QUERY_KEY },
            updateImagePage(result.image.id, apply),
          ),
          refresh(FILTERED_IMAGES_KEY, "active"),
          refresh(IMAGE_NEIGHBORS_QUERY_KEY, "active"),
        ]);
        leaving.leave();
        onClose();
        toast.show({ tone: "success", message: t("imageDetail.saved") });
      } else {
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("imageDetail.gone"),
        });
        leaving.leave();
        onClose();
        await Promise.all([
          refresh(imageQueryKey(id)),
          removeImageFromLists({ refresh, updatePages }, id),
        ]);
      }
    },
    onError: () => {
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("imageDetail.saveFailed"),
      });
      void refresh(imageQueryKey(image.id), "active");
      void refresh(IMAGES_QUERY_KEY, "active");
      void refresh(IMAGE_NEIGHBORS_QUERY_KEY, "active");
    },
  });

  const form = useAppForm({
    canSubmitWhenInvalid: true,
    defaultValues: initial,
    onSubmit: ({ value }) => {
      toast.close(failureToastId);
      saving.mutate(value);
    },
  });

  const changed = (): boolean => hasUnsavedChanges(initial, form.state.values);

  const leaving = useLeaveConfirmation(() => saving.isPending || changed());

  const leavingWhileSaving = leaving._tag === "Asking" && saving.isPending;

  const requestClose = (): void => {
    if (changed()) setConfirmClose(true);
    else close();
  };

  const stay = (): void => {
    leaving.stay();

    setConfirmClose(false);
  };

  const check = (name: keyof typeof INVALID) =>
    checkAfterSubmit((value: string) =>
      isValidImageText(name, value) ? undefined : t(INVALID[name]),
    );

  return {
    form,
    isSaving: saving.isPending,
    check,
    requestClose,
    stay,
    discard: (): void => {
      leaving.leave();
      close();
    },
    confirmation: {
      isOpen: confirmClose || leaving._tag === "Asking",
      whileSaving: leavingWhileSaving,
    },
  };
};

/** 画像のタイトル・説明・alt のフォームと、閉じる前と離れる前の確かめの状態と操作。 */
export type ImageEditor = ReturnType<typeof useEditImage>;
