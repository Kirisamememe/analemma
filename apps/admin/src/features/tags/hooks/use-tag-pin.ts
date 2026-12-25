import { useRef, useState } from "react";

import { useListTransition } from "@analemma/ui/primitives/collections";
import { useToast } from "@analemma/ui/primitives/overlays";

import type { ApiClient } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import type { PendingTagChange } from "@/features/tags/logic/apply-tag-change";
import {
  pinTag,
  refreshTags,
  reorderPinnedTags,
  unpinTag,
} from "@/features/tags/queries/manage-tags";
import { useTranslate } from "@/i18n/use-translate";

const FAILURE_TOAST_ID = "tag-pin";

const FAILURES = {
  NOT_FOUND: "tagManager.gone",
  ORDER_MISMATCH: "tagManager.orderMismatch",
} as const;

type Request = {
  /** 送信ごとの識別番号。 */
  readonly id: number;
  /** 送信する変更。 */
  readonly change: PendingTagChange;
  /** 成功し、一覧の取り直しが終わった後に呼ぶ関数。 */
  readonly onSucceeded?: (() => void) | undefined;
};

const sendPinChange = (api: ApiClient, change: PendingTagChange) => {
  switch (change.kind) {
    case "pin":
      return pinTag(api, change.id);
    case "unpin":
      return unpinTag(api, change.id);
    case "reorder":
      return reorderPinnedTags(api, change.tagIds);
  }
};

/** タグの固定・解除と固定タグの並べ替えを送信し、仮の表示状態を管理する。 */
export const useTagPin = () => {
  const t = useTranslate();
  const { api } = useAppContext();
  const cache = useApiCache();
  const toast = useToast();
  const runTransition = useListTransition();
  const [pending, setPending] = useState<PendingTagChange>();
  const nextId = useRef(0);
  const activeId = useRef<number | null>(null);

  const finish = (id: number): void => {
    if (activeId.current === id) activeId.current = null;
  };

  const { mutate, isPending } = useApiMutation({
    send: async ({ change }: Request) => sendPinChange(api, change),
    onSuccess: async (result, { id, onSucceeded }) => {
      await refreshTags(cache);
      finish(id);

      if (result._tag === "Succeeded") {
        setPending(undefined);
        onSucceeded?.();
      } else {
        runTransition(() => {
          setPending(undefined);
        });
        toast.show({
          id: FAILURE_TOAST_ID,
          tone: "danger",
          message: t(FAILURES[result.code]),
        });
      }
    },
    onError: ({ id, change }) => {
      void refreshTags(cache);
      finish(id);
      runTransition(() => {
        setPending(undefined);
      });
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t(
          change.kind === "reorder"
            ? "tagManager.reorderFailed"
            : "tagManager.pinFailed",
        ),
      });
    },
  });

  const start = (change: PendingTagChange, onSucceeded?: () => void): void => {
    if (activeId.current !== null) return;

    toast.close(FAILURE_TOAST_ID);
    nextId.current += 1;
    const id = nextId.current;
    activeId.current = id;

    if (change.kind === "reorder") {
      setPending(change);
    } else {
      runTransition(() => {
        if (activeId.current === id) setPending(change);
      });
    }

    mutate({ id, change, onSucceeded });
  };

  return {
    pending,
    isUpdating: isPending,
    pin: (id: string, onSucceeded?: () => void) => {
      start({ kind: "pin", id }, onSucceeded);
    },
    unpin: (id: string, onSucceeded?: () => void) => {
      start({ kind: "unpin", id }, onSucceeded);
    },
    reorder: (tagIds: readonly string[]) => {
      start({ kind: "reorder", tagIds });
    },
  };
};
