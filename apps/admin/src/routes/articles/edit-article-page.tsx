import { useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { EditArticleSection } from "@/features/articles/editor/edit-article-section";
import { openMarkdownEditor } from "@/routes/articles/open-markdown-editor";
import { BackRouteLink } from "@/routes/navigation/back-route-link";

/** 記事の本文と記事情報を編集する画面。 */
export const EditArticlePage = (): ReactNode => {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/signed-in/articles/$id" });

  const back = (
    <BackRouteLink to="/articles">{t("articles.backToList")}</BackRouteLink>
  );

  return (
    <EditArticleSection id={id} back={back} openEditor={openMarkdownEditor} />
  );
};
