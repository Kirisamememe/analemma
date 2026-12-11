import type { ReactNode } from "react";

import type { ValueStore } from "@/features/articles/editor/create-body-mount";
import { useValueStore } from "@/features/articles/editor/hooks/use-value-store";
import { SourceWrapToggle } from "@/features/articles/ui/editor/source-wrap-toggle";
import { useTranslate } from "@/i18n/use-translate";

/** ソースの折り返しの操作に渡す値。 */
type Props = {
  /** ソースエディタの行を折り返しているか。 */
  store: ValueStore<boolean>;
  /** 折り返すかを切り替える。 */
  onChange: (isWrapping: boolean) => void;
};

/** ソースエディタの長い行を折り返しているかを読み、押したら切り替える。 */
export const SourceWrapControl = ({ store, onChange }: Props): ReactNode => {
  const t = useTranslate();
  const isWrapping = useValueStore(store);

  return (
    <SourceWrapToggle
      isWrapping={isWrapping}
      labels={{
        wrap: t("articles.editor.wrap"),
        unwrap: t("articles.editor.unwrap"),
      }}
      onToggle={() => {
        onChange(!isWrapping);
      }}
    />
  );
};
