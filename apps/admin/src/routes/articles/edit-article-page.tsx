import { useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Text } from "@analemma/ui/typography";

import { EditArticleSection } from "@/features/articles/editor/edit-article-section";
import { openMarkdownEditor } from "@/routes/articles/open-markdown-editor";
import { RouteLink } from "@/routes/navigation/route-link";

/** 記事の本文と記事情報を編集する画面。 */
export const EditArticlePage = (): ReactNode => {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/signed-in/articles/$id" });

  const back = (
    <Text variant="caption">
      <RouteLink to="/articles" variant="back">
        {t("articles.backToList")}
      </RouteLink>
    </Text>
  );

  return (
    <EditArticleSection id={id} back={back} openEditor={openMarkdownEditor} />
  );
};
