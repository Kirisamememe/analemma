import { useNavigate, useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useArticlePreview } from "./hooks/use-article-preview";

import { BackLink } from "@/components/shell/ui/back-link";
import { EditArticleSection } from "@/features/articles/editor/edit-article-section";
import { articleBodyFormat } from "@/routes/articles/article-body-format";
import { openMarkdownEditor } from "@/routes/articles/open-markdown-editor";
import { BackRouteLink } from "@/routes/navigation/back-route-link";

/** 記事の本文と記事情報を編集し、プレビューで確かめる画面。 */
export const EditArticlePage = (): ReactNode => {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/signed-in/articles/$id" });
  const navigate = useNavigate();
  const { isOpen, href, open, close } = useArticlePreview(id);

  const back = (
    <BackRouteLink to="/articles">{t("articles.backToList")}</BackRouteLink>
  );

  const backToEditing = (
    <BackLink href={href} navigation={{ disabled: false, open: close }}>
      {t("articles.preview.back")}
    </BackLink>
  );

  return (
    <EditArticleSection
      id={id}
      back={back}
      openEditor={openMarkdownEditor}
      preview={{
        isOpen,
        open,
        close,
        onPublished: () => {
          void navigate({ to: "/articles" });
        },
        back: backToEditing,
        format: articleBodyFormat,
      }}
    />
  );
};
