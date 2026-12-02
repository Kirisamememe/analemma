import { createContext } from "react";

import type { ApiOutputs } from "@/api/api-types";

/** 選択中のタグをいずれか含む枚数とすべて含む枚数。 */
export const MatchCountsContext = createContext<
  | {
      /** 全画像の枚数。 */
      total: number;
      /** 現在のタグの集計結果。 */
      counts:
        | Pick<ApiOutputs["admin"]["images"]["counts"], "any" | "all">
        | undefined;
    }
  | undefined
>(undefined);
