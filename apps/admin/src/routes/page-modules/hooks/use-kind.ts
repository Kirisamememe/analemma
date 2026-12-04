import type { PageModuleContent } from "@analemma/contract";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { callApi } from "@/api/call-api";
import {
  type QueryRetry,
  useApiCache,
  useApiQuery,
} from "@/api/server-state/server-state";
import { canEditStoredContent } from "@/features/page-modules/editor/logic/stored-content";
import {
  KIND_STALE_TIME,
  kindQueryKey,
} from "@/features/page-modules/queries/page-modules-query";

type Kind = ApiOutputs["admin"]["kinds"]["get"];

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

  const query = useApiQuery({
    key,
    staleTime: KIND_STALE_TIME,
    onRefreshError: "keepWithRetry",
    canReuse: (result) =>
      result._tag === "Succeeded" &&
      canEditStoredContent(result.data.fields, content),
    load:
      name === undefined
        ? undefined
        : () => callApi(api.admin.kinds.get({ name }), ["NOT_FOUND"]),
  });

  if (query._tag !== "Loaded") return query;

  if (query.data._tag === "Failed") return { _tag: "NotFound" };

  if (!canEditStoredContent(query.data.data.fields, content)) {
    return {
      _tag: "Incompatible",
      kind: query.data.data,
      isRetrying: false,
      retry: () => {
        void cache.refresh(key);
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
