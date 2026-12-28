import { useContext, useSyncExternalStore } from "react";

import { ChangedFieldsContext } from "./changed-fields-context";

import { useTranslate } from "@/i18n/use-translate";

const noop = (): void => undefined;

/** 指定した場所の値を変えたことを示す文言を購読する。 */
export const useChangedLabel = (name: string): string | undefined => {
  const store = useContext(ChangedFieldsContext);
  const t = useTranslate();

  const isChanged = useSyncExternalStore(
    (listener) => store?.subscribe(listener) ?? noop,
    () => store?.isChanged(name) === true,
    () => false,
  );

  return isChanged ? t("ui.changed") : undefined;
};
