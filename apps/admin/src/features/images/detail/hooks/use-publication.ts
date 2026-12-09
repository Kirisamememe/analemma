import { useToast } from "@analemma/ui/primitives/overlays";

import { setPublication } from "../queries/image-actions";
import { useImageCache } from "./use-image-cache";
import { useImageDialog } from "./use-image-dialog";

import { useAppContext } from "@/api/app-context";
import { useApiMutation } from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { useTranslate } from "@/i18n/use-translate";
import type { AdminImage } from "@/queries/image-query";

/** 画像の公開と非公開を切り替える操作を持つ。 */
export const usePublication = (
  image: Pick<AdminImage, "id" | "status">,
  isDisabled: boolean,
) => {
  const t = useTranslate();
  const dialog = useImageDialog(image.id, isDisabled);
  const toast = useToast();
  const failureToastId = toastId("image-publication", image.id);
  const cache = useImageCache();
  const { api } = useAppContext();

  const publication = useApiMutation({
    key: ["admin", "images", "publication", image.id],
    scope: `image:${image.id}`,
    send: (published: boolean) =>
      setPublication(api, { id: image.id, published }),
    onSuccess: async (result, published) => {
      if (!published) dialog.close();

      if (result._tag === "Failed") {
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("imageDetail.gone"),
        });
        await Promise.all([
          cache.replaceImage(image.id, result),
          cache.dropFromList(image.id),
        ]);
      } else {
        await cache.applyChange(result.data, "publication");

        const message =
          result.data.status === "published"
            ? "imageDetail.publishDone"
            : "imageDetail.unpublishDone";

        toast.show({ tone: "success", message: t(message) });
      }
    },
    onError: () => {
      void cache.refreshList();
      void cache.refreshNeighbors();
      void cache.refreshImage(image.id); // 変えられてから応答だけが失敗したときも、画面を合わせる
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("imageDetail.publicationFailed"),
      });
    },
  });

  const send = (published: boolean): void => {
    toast.close(failureToastId);
    publication.mutate(published);
  };

  return {
    /** 非公開にする確かめを開いているか。 */
    isConfirming: dialog.isOpen,
    /** 切り替えを送っているか。 */
    isPending: publication.isPending,
    /** 公開と非公開を切り替える。 */
    toggle: (): void => {
      if (isDisabled) return;

      if (image.status === "published") dialog.open();
      else send(true);
    },
    /** 確かめたうえで非公開にする。 */
    unpublish: (): void => {
      if (dialog.isOpen) send(false);
    },
    /** 確かめを閉じる。 */
    cancel: (): void => {
      toast.close(failureToastId);
      dialog.close();
    },
  };
};
