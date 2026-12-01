import { useState } from "react";

import { useListTransition } from "@analemma/ui/primitives/collections";
import { useFailureToast } from "@analemma/ui/primitives/overlays";

import type { ApiClient } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import type { PendingTagChange } from "@/features/tags/logic/apply-tag-change";
import { pinTag, reorderPinnedTags } from "@/features/tags/queries/manage-tags";
import { useTranslate } from "@/i18n/use-translate";
import { invalidateTags } from "@/queries/tags-query";

const FAILURES = {
  NOT_FOUND: "tagManager.gone",
  ORDER_MISMATCH: "tagManager.orderMismatch",
} as const;

const sendPinChange = (api: ApiClient, change: PendingTagChange) => {
  switch (change.kind) {
    case "pin":
      return pinTag(api, change.id);
    case "reorder":
      return reorderPinnedTags(api, change.tagIds);
  }
};

/** 固定タグの固定・並べ替えを送信し、仮の表示状態を管理する。 */
export const useTagPin = () => {
  const t = useTranslate();
  const { api } = useAppContext();
  const cache = useApiCache();
  const failure = useFailureToast();
  const runTransition = useListTransition();
  const [pending, setPending] = useState<PendingTagChange>();

  const updating = useApiMutation({
    send: async (change: PendingTagChange) => sendPinChange(api, change),
    onSuccess: async (result) => {
      await invalidateTags(cache);

      if (result._tag === "Succeeded") {
        setPending(undefined);
      } else {
        runTransition(() => {
          setPending(undefined);
        });
        failure.show(t(FAILURES[result.code]));
      }
    },
    onError: (input) => {
      void invalidateTags(cache);
      runTransition(() => {
        setPending(undefined);
      });
      failure.show(
        t(
          input.kind === "reorder"
            ? "tagManager.reorderFailed"
            : "tagManager.pinFailed",
        ),
      );
    },
  });

  const start = (change: PendingTagChange): void => {
    if (updating.isPending) return;

    failure.close();

    if (change.kind === "reorder") {
      setPending(change);
    } else {
      runTransition(() => {
        setPending(change);
      });
    }

    updating.mutate(change);
  };

  return {
    pending,
    isUpdating: updating.isPending,
    pin: (id: string) => {
      start({ kind: "pin", id });
    },
    reorder: (tagIds: readonly string[]) => {
      start({ kind: "reorder", tagIds });
    },
  };
};
