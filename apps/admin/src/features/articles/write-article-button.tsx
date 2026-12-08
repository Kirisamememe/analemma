import { type ReactNode, useRef } from "react";

import { Button } from "@analemma/ui/primitives/button";

import { useCreateNewArticle } from "@/features/articles/hooks/use-create-new-article";
import { useTranslate } from "@/i18n/use-translate";

/** 記事を書くボタンに渡す値。 */
type Props = {
  /** 作った下書きの編集の画面を開く。 */
  onCreated: (id: string) => void;
};

/** 新規の下書きを作り、作れたら編集の画面を開くボタン。 */
export const WriteArticleButton = ({ onCreated }: Props): ReactNode => {
  const t = useTranslate();
  const button = useRef<HTMLButtonElement>(null); // 画面を離れると null になる

  const writing = useCreateNewArticle({
    onCreated: (id) => {
      if (button.current !== null) onCreated(id); // 作り終える前に画面を離れていたら、移った先の画面から動かさない
    },
  });

  return (
    <Button
      ref={button}
      icon="plus"
      isPending={writing.isPending}
      pendingLabel={t("ui.pending")}
      tone="primary"
      onPress={writing.create}
    >
      {t("articles.write")}
    </Button>
  );
};
