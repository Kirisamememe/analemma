import { useCallback, useRef, useState } from "react";

import { PHOTO_MAX_BYTES } from "@analemma/contract";
import { useToast } from "@analemma/ui/primitives/overlays";

import { createUploadValue } from "../upload-value";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { useLeaveConfirmation } from "@/api/use-leave-confirmation";
import { deleteImage } from "@/features/images/queries/delete-image";
import { removeImageFromLists } from "@/features/images/queries/image-changes";
import { useUploadMetadata } from "@/features/images/upload/hooks/use-upload-metadata";
import {
  type ConversionResult,
  isReplacing,
  withAdded,
  withConverted,
  withRetryStarted,
} from "@/features/images/upload/logic/image-conversions";
import {
  type ImageUpload,
  clearFinished,
  deferUpload,
  hasUnsentImages,
  nextUploads,
  queueImages,
  retryUpload,
  withStatus,
} from "@/features/images/upload/logic/image-uploads";
import { uploadImage } from "@/features/images/upload/queries/upload-image";
import { useTranslate } from "@/i18n/use-translate";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import { imageQueryKey } from "@/queries/image-query";
import {
  IMAGES_QUERY_KEY,
  FILTERED_IMAGES_KEY,
  prependImage,
} from "@/queries/images-query";

type Transfer = ImageUpload & {
  /** この送信試行で受け取った転送率を記録する。 */
  readonly progress: ReturnType<typeof createUploadValue<number>>;
};

const LOGIN_PATH = "/login"; // セッションが切れたときに移る先。止めると、送れない画面に残る
const RETRY_FAILURE_TOAST_ID = "image-upload-retry";
const MAX_IN_FLIGHT = 2; // server が同時に受ける枚数と同じ
const BUSY_WAIT = 10_000; // server が 503 に添える Retry-After と同じ時間(ms)

type Change = (current: readonly ImageUpload[]) => readonly ImageUpload[];

type ImageUploadsOptions = {
  /** 入力の保存が済んだときに呼ぶ関数。 */
  readonly onComplete?: () => void;
  /** server の受付が埋まっていた後、2枚で送るのを控える時間(ms)。 */
  readonly busyWait?: number;
};

/** 送る画像の一覧と、画像を足す・送り直す・結果を閉じる操作。 */
export const useImageUploads = ({
  onComplete,
  busyWait = BUSY_WAIT,
}: ImageUploadsOptions = {}) => {
  const { api } = useAppContext();
  const t = useTranslate();
  const toast = useToast();
  const { refresh, updatePages } = useApiCache();

  const closeFailure = useCallback((): void => {
    toast.close(RETRY_FAILURE_TOAST_ID);
  }, [toast]);

  const [uploads, setUploads] = useState<readonly ImageUpload[]>([]);
  const latest = useRef(uploads); // 送り終えたときに、次に送る画像を選ぶ
  const active = useRef(true); // 画面を離れたら、次の画像を送らない
  const expired = useRef(false); // セッションが切れたら、ログインの画面へ移るのを止めない
  const busy = useRef<ReturnType<typeof setTimeout>>(undefined); // server の受付が空くのを待つ間は、送り終えて空いた枠でだけ送る

  const apply = useCallback((change: Change): void => {
    latest.current = change(latest.current);
    setUploads(latest.current);
  }, []);

  const metadata = useUploadMetadata(uploads, {
    isActive: () => active.current,
    onComplete: () => {
      closeFailure();
      apply(clearFinished);
      onComplete?.();
    },
  });

  const leaving = useLeaveConfirmation((destination) => {
    if (destination === LOGIN_PATH) {
      active.current = false; // ログインの画面へ移るなら、確かめずに残りの画像を送らない

      return false;
    }

    return (
      !expired.current &&
      (hasUnsentImages(latest.current) ||
        metadata.isDirty() ||
        metadata.isSaving)
    );
  });

  const waitForServer = (): void => {
    clearTimeout(busy.current);
    busy.current = setTimeout(() => {
      busy.current = undefined;
      sendNext();
    }, busyWait);
  };

  const sending = useApiMutation({
    send: async (upload: Transfer) => {
      const result = await uploadImage(api, {
        file: upload.file,
        onUploadProgress: (fraction) => {
          upload.progress.set(
            fraction === 1 ? 100 : Math.min(99, Math.round(fraction * 100)),
          );
        },
      });

      if (result._tag === "SessionExpired") {
        expired.current = true;

        throw result.error;
      }

      return result;
    },
    onSuccess: async (result, upload) => {
      if (result._tag === "Busy") {
        apply(deferUpload(upload.id));
        waitForServer(); // 受けていないことが確かなので、送り直しても二重に登録されない

        return;
      }

      apply(
        result._tag === "Added"
          ? withAdded(upload.id, result.image)
          : withStatus(upload.id, "unsupported"),
      );
      sendNext("freed");

      if (result._tag !== "Added") return;

      await Promise.all([
        refresh(IMAGE_COUNTS_KEY, "active"),
        active.current && upload.retried !== true
          ? Promise.all([
              updatePages(IMAGES_QUERY_KEY, prependImage(result.image)),
              refresh(FILTERED_IMAGES_KEY, "active"),
            ])
          : refresh(IMAGES_QUERY_KEY),
      ]); // 送り直した画像は、前の送信で登録されていることがある
    },
    onError: (upload) => {
      apply(withStatus(upload.id, "failed"));
      void refresh(IMAGE_COUNTS_KEY, "active");
      void refresh(IMAGES_QUERY_KEY); // 登録できたかが分からないので、一覧を server に合わせる
      sendNext("freed");
    },
  });

  const { mutate } = sending;

  const sendNext = useCallback(
    (slot?: "freed"): void => {
      if (!active.current || expired.current) return;

      const isWaiting = busy.current !== undefined;

      if (isWaiting && slot !== "freed") return;

      for (const next of nextUploads(
        latest.current,
        isWaiting ? 1 : MAX_IN_FLIGHT,
      )) {
        const transfer: Transfer = {
          ...next,
          status: "sending",
          progress: createUploadValue(0),
        };

        apply((current) =>
          current.map((upload) => (upload.id === next.id ? transfer : upload)),
        );
        mutate(transfer);
      }
    },
    [apply, mutate],
  );

  const add = useCallback(
    (files: readonly File[]): void => {
      apply((current) =>
        queueImages(current, { files, maxBytes: PHOTO_MAX_BYTES }),
      );
      sendNext();
    },
    [apply, sendNext],
  );

  const { isSaving } = metadata;

  const { forgetSaved } = metadata;

  const resend = useCallback(
    (id: number): void => {
      forgetSaved(id); // 新しい画像には、前の画像に保存できた値も保存し直す
      apply(retryUpload(id));
      sendNext();
    },
    [apply, forgetSaved, sendNext],
  );

  const { mutate: removeFailed } = useApiMutation({
    send: ({ imageId }: Pick<ConversionResult, "id" | "imageId">) =>
      deleteImage(api, imageId),
    onSuccess: async (_removed, replaced) => {
      await Promise.all([
        removeImageFromLists({ refresh, updatePages }, replaced.imageId),
        refresh(imageQueryKey(replaced.imageId), "active"),
      ]);

      if (isReplacing(latest.current, replaced)) resend(replaced.id);
    },
    onError: ({ id }) => {
      apply(withRetryStarted(id, false));
      toast.show({
        id: RETRY_FAILURE_TOAST_ID,
        tone: "danger",
        message: t("imageUpload.retryFailed"),
      });
    },
  });

  const retry = useCallback(
    (id: number): void => {
      if (isSaving) return;

      closeFailure();

      const failed = latest.current.find((upload) => upload.id === id);

      if (failed?.status === "replacing") return; // 前の画像を消し終えるまで、もう一度は送らない

      if (failed?.status === "interrupted" && failed.imageId !== undefined) {
        apply(withRetryStarted(id, true));
        removeFailed({ id, imageId: failed.imageId }); // 変換できなかった画像を消してから、同じファイルを送り直す

        return;
      }

      resend(id);
    },
    [apply, closeFailure, isSaving, removeFailed, resend],
  );

  const settle = useCallback(
    (result: ConversionResult): void => {
      apply(withConverted(result));
    },
    [apply],
  );

  const { reset } = metadata;

  const clear = useCallback((): void => {
    closeFailure();
    reset();
    apply(clearFinished);
  }, [apply, closeFailure, reset]);

  const track = useCallback((element: HTMLElement | null) => {
    if (element === null) return;

    active.current = true;

    return () => {
      active.current = false;
      clearTimeout(busy.current);
      busy.current = undefined;
    };
  }, []);

  const leave = () => {
    if (leaving._tag === "Asking") active.current = false;

    leaving.leave();
  };

  return {
    uploads,
    metadata,
    leaving: { ...leaving, leave },
    add,
    retry,
    settle,
    clear,
    closeFailure,
    track,
  };
};
