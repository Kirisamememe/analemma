import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";

import {
  type PublishTarget,
  useArticlePublish,
} from "./hooks/use-article-publish";

import { useTranslate } from "@/i18n/use-translate";

/** 「公開する」のボタンに渡す値。 */
type Props = PublishTarget & {
  /** 記事情報に足りないものがあり、公開できないか。 */
  isBlocked: boolean;
};

/** 下書きか非公開の記事を、プレビューで確かめた内容で公開するボタン。 */
export const PublishArticleButton = ({
  isBlocked,
  id,
  status,
  title,
  session,
  problems,
  onPublished,
}: Props): ReactNode => {
  const t = useTranslate();

  const { isPending, publish } = useArticlePublish({
    id,
    status,
    title,
    session,
    problems,
    onPublished,
  });

  return (
    <Button
      isDisabled={isBlocked}
      isPending={isPending}
      pendingLabel={t("articles.preview.publishing")}
      size="sm"
      tone="primary"
      onPress={publish}
    >
      {t("articles.publish")}
    </Button>
  );
};
