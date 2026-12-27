import { kindQueryKey, loadKind } from "../queries/kinds-query";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { type QueryRetry, useApiQuery } from "@/api/server-state/server-state";

/** 種類の定義を取得した結果。 */
export type KindQueryResult =
  | {
      /** どの結果か。 */
      readonly _tag: "Loading";
    }
  | (Record<"_tag", "Failed"> & QueryRetry)
  | {
      /** どの結果か。 */
      readonly _tag: "NotFound";
    }
  | {
      /** どの結果か。 */
      readonly _tag: "Loaded";
      /** 取得した種類の定義。 */
      readonly kind: ApiOutputs["admin"]["kinds"]["get"];
    };

/** 種類の定義を、画面を開くたびに読む。 */
export const useKind = (name: string | undefined): KindQueryResult => {
  const { api } = useAppContext();

  const query = useApiQuery({
    key: kindQueryKey(name),
    load: name === undefined ? undefined : () => loadKind(api, name),
  });

  if (query._tag !== "Loaded") return query;

  return query.data._tag === "Failed"
    ? { _tag: "NotFound" }
    : { _tag: "Loaded", kind: query.data.data };
};
