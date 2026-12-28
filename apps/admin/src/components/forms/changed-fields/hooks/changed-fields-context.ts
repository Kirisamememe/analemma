import { createContext } from "react";

/** フォームの欄ごとに、保存した値から変えたかを答える store。 */
export type ChangedFields = {
  /** 変化を購読する。 */
  readonly subscribe: (listener: () => void) => () => void;
  /** 指定した場所の値を、保存した値から変えたかを返す。 */
  readonly isChanged: (name: string) => boolean;
};

/** フォームの欄へ、変えたかを答える store を渡す context。 */
export const ChangedFieldsContext = createContext<ChangedFields | undefined>(
  undefined,
);
