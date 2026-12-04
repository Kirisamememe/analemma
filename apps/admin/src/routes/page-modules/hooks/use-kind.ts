import { useMemo, useState } from "react";

import type { PageModuleContent } from "@analemma/contract";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { callApi } from "@/api/call-api";
import {
  type QueryRetry,
  useApiCache,
  useApiQuery,
} from "@/api/server-state/server-state";
import { createStoredContentCheck } from "@/features/page-modules/editor/logic/stored-content";
import {
  KIND_STALE_TIME,
  kindQueryKey,
} from "@/features/page-modules/queries/page-modules-query";

type Kind = ApiOutputs["admin"]["kinds"]["get"];

type RetryingIncompatible = {
  /** 取り直している種類の名前。 */
  readonly name: string;
  /** 取り直しの前に表示していた種類の定義。 */
  readonly kind: Kind;
};

/** 種類の定義を取得し、保存済みの中身との互換性を判定した結果。 */
export type KindQueryResult =
  | {
      /** どの結果か。 */
      readonly _tag: "Loading";
    }
  | (Record<"_tag", "Failed"> & QueryRetry)
  | (Record<"_tag", "Incompatible"> &
      QueryRetry & {
        /** 保存済みの中身を編集できない種類の定義。 */
        readonly kind: Kind;
      })
  | {
      /** どの結果か。 */
      readonly _tag: "NotFound";
    }
  | {
      /** どの結果か。 */
      readonly _tag: "Loaded";
      /** 取得した種類の定義。 */
      readonly kind: Kind;
      /** 前の定義を表示したまま、失敗した更新をやり直す操作。 */
      readonly refreshFailure?: QueryRetry | undefined;
    };

/** 種類の定義を読み、保存済みの中身を編集できる定義だけを使い回す。 */
export const useKind = (
  name: string | undefined,
  content?: PageModuleContent,
): KindQueryResult => {
  const { api } = useAppContext();
  const cache = useApiCache();
  const key = kindQueryKey(name);
  const [retrying, setRetrying] = useState<RetryingIncompatible>();

  const fits = useMemo(() => createStoredContentCheck(content), [content]);

  const query = useApiQuery({
    key,
    staleTime: KIND_STALE_TIME,
    onRefreshError: "keepWithRetry",
    canReuse: (result) =>
      result._tag === "Succeeded" && fits(result.data.fields),
    load:
      name === undefined
        ? undefined
        : () => callApi(api.admin.kinds.get({ name }), ["NOT_FOUND"]),
  });

  const activeRetry =
    name !== undefined && retrying?.name === name ? retrying : undefined;

  if (query._tag === "Loading") {
    if (activeRetry !== undefined) {
      return {
        _tag: "Incompatible",
        kind: activeRetry.kind,
        isRetrying: true,
        retry: () => undefined,
      };
    }

    return query;
  }

  if (query._tag !== "Loaded") return query;

  if (query.data._tag === "Failed") return { _tag: "NotFound" };

  if (!fits(query.data.data.fields)) {
    const incompatible = query.data.data;

    return {
      _tag: "Incompatible",
      kind: incompatible,
      isRetrying: activeRetry !== undefined,
      retry: () => {
        if (name === undefined || activeRetry !== undefined) return;

        setRetrying({ name, kind: incompatible });
        void cache.refresh(key).finally(() => {
          setRetrying(undefined);
        });
      },
    };
  }

  return {
    _tag: "Loaded",
    kind: query.data.data,
    ...(query.refreshFailure === undefined
      ? {}
      : { refreshFailure: query.refreshFailure }),
  };
};
