import { type ReactNode, useState } from "react";

import { Badge } from "@analemma/ui/primitives/badge";

import { ArticleCharacterCount } from "./article-character-count";
import { ArticleSaveStatus } from "./article-save-status";
import { ArticleInfoFields } from "./info/article-info-fields";
import { ArticleTagField } from "./info/article-tag-field";
import { SourceWrapControl } from "./source-wrap-control";
import { FormatControls } from "./toolbar/format-controls";

import { useAppContext } from "@/api/app-context";
import { ArticleUpdateButton } from "@/features/articles/article-update-button";
import { useBodyImageStates } from "@/features/articles/body-images/hooks/use-body-image-states";
import { useBodyMount } from "@/features/articles/editor/hooks/use-body-mount";
import { useInfoForm } from "@/features/articles/editor/hooks/use-info-form";
import { useInfoPanel } from "@/features/articles/editor/hooks/use-info-panel";
import { usePreviewFocus } from "@/features/articles/editor/hooks/use-preview-focus";
import type { ArticleOpening } from "@/features/articles/editor/logic/article-opening";
import { openMarkdownEditor } from "@/features/articles/editor/open-markdown-editor";
import { useArticleSession } from "@/features/articles/hooks/use-article-session";
import { ArticlePreviewScreen } from "@/features/articles/preview/article-preview-screen";
import type { PreviewAccess } from "@/features/articles/preview/logic/preview-access";
import type { ArticleDetail } from "@/features/articles/queries/article-query";
import { ArticleEditorLayout } from "@/features/articles/ui/editor/article-editor-layout";
import { ArticleInfoPanel } from "@/features/articles/ui/editor/article-info-panel";
import { PaneToggle } from "@/features/articles/ui/editor/header/pane-toggle";
import { PreviewButton } from "@/features/articles/ui/editor/header/preview-button";
import { ArticleEditorPanes } from "@/features/articles/ui/editor/panes/article-editor-panes";
import { ArticleEditorStats } from "@/features/articles/ui/editor/panes/article-editor-stats";
import { SourcePane } from "@/features/articles/ui/editor/panes/source-pane";
import { WysiwygPane } from "@/features/articles/ui/editor/panes/wysiwyg-pane";
import { ArticleEditorToolbar } from "@/features/articles/ui/editor/toolbar/article-editor-toolbar";
import { EditingWithPreview } from "@/features/articles/ui/preview/editing-with-preview";
import { createValueStore } from "@/features/articles/value-store";
import { useTranslate } from "@/i18n/use-translate";
import { loadImagesById } from "@/queries/image-query";

/** 編集の画面に渡す値。 */
type Props = {
  /** 開いた記事。 */
  article: ArticleDetail;
  /** 開くときに出す内容。 */
  opening: ArticleOpening;
  /** 一覧へ戻るリンク。 */
  back: ReactNode;
  /** プレビューの開閉。 */
  preview: PreviewAccess;
  /** 保存先の方が新しく、保存を断られたときに呼ぶ関数。 */
  onStale: () => void;
};

const STATUS_KEYS = {
  draft: "articles.editor.draft",
  published: "articles.published",
  unpublished: "articles.unpublished",
} as const;

/** 開いた記事の本文を2つのエディタで、記事情報を欄で編集し、書きかけを変更から5秒で保存する。 */
export const ArticleEditor = ({
  article,
  opening,
  back,
  preview,
  onStale,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const { content, restoredAt, backupSavedAt } = opening;

  const session = useArticleSession(article, {
    restoredAt,
    backupSavedAt,
    onStale,
  });

  const { form, fields, problems, uncommittedInputs } = useInfoForm(content);

  const imageStates = useBodyImageStates();

  const mount = useBodyMount({
    doc: content.body,
    open: openMarkdownEditor,
    session,
    fields,
    loadImages: (ids) => loadImagesById(api, ids),
    imageStates,
  });

  const { previewRef, infoRef, fixNext } = usePreviewFocus(mount.focus);
  const [tags] = useState(() => createValueStore(article.tags));
  const [isSourceOpen, setIsSourceOpen] = useState(false);
  const info = useInfoPanel();

  const openInfo = (): void => {
    info.setIsOpen(true); // 直す欄が見えるように、閉じていれば開く
  };

  const status = (
    <Badge
      tone={article.status === "published" ? "success" : "neutral"}
      variant="soft"
    >
      {t(STATUS_KEYS[article.status])}
    </Badge>
  );

  const views = (
    <>
      {isSourceOpen && (
        <SourceWrapControl
          store={mount.sourceWrapping}
          onChange={mount.setSourceWrapping}
        />
      )}
      <PaneToggle
        icon="file-code-corner"
        isOpen={isSourceOpen}
        labels={{
          name: t("articles.editor.source"),
          show: t("articles.editor.showSource"),
          hide: t("articles.editor.hideSource"),
        }}
        onToggle={() => {
          setIsSourceOpen(!isSourceOpen);
        }}
      />
      <PaneToggle
        icon="file-pen-line"
        isOpen={info.isOpen}
        labels={{
          name: t("articles.editor.info"),
          show: t("articles.editor.showInfo"),
          hide: t("articles.editor.hideInfo"),
        }}
        onToggle={() => {
          info.setIsOpen(!info.isOpen);
        }}
      />
    </>
  );

  const actions = (
    <>
      <PreviewButton
        label={t("articles.preview.label")}
        onPress={preview.open}
      />
      {article.status !== "draft" && (
        <ArticleUpdateButton
          problems={problems}
          session={session}
          uncommittedInputs={uncommittedInputs}
          onRefused={openInfo}
        />
      )}
    </>
  );

  const editing = (
    <ArticleEditorLayout
      actions={actions}
      back={back}
      info={
        <ArticleInfoPanel
          closeLabel={t("articles.editor.closeInfo")}
          contentRef={infoRef}
          isCovered={preview.isOpen}
          isOpen={info.isOpen}
          isWide={info.isWide}
          label={t("articles.editor.info")}
          onOpenChange={info.setIsOpen}
          widthRef={info.widthRef}
        >
          <ArticleInfoFields
            form={form}
            problems={problems}
            uncommittedInputs={uncommittedInputs}
            onChange={session.touch}
            onTitleChange={(title) => {
              mount.setTitle(title);
              session.touch();
            }}
          />
          <ArticleTagField articleId={article.id} tags={tags} />
        </ArticleInfoPanel>
      }
      status={status}
      toolbar={
        <ArticleEditorToolbar label={t("articles.editor.toolbar")}>
          <FormatControls mount={mount} />
        </ArticleEditorToolbar>
      }
      views={views}
    >
      <ArticleEditorPanes>
        <SourcePane
          editorRef={mount.source}
          isOpen={isSourceOpen}
          label={t("articles.editor.sourceEditor")}
        />
        <WysiwygPane
          editorRef={mount.wysiwyg}
          isSourceOpen={isSourceOpen}
          label={t("articles.editor.wysiwygEditor")}
        />
        <ArticleEditorStats coverRef={mount.bottomCover}>
          <ArticleCharacterCount store={mount.length} />
          <ArticleSaveStatus store={session.status} />
        </ArticleEditorStats>
      </ArticleEditorPanes>
    </ArticleEditorLayout>
  );

  return (
    <EditingWithPreview
      editing={editing}
      previewRef={previewRef}
      preview={
        preview.isOpen ? (
          <ArticlePreviewScreen
            article={article}
            preview={preview}
            problems={problems}
            read={mount.read}
            session={session}
            status={status}
            tags={tags.store}
            uncommittedInputs={uncommittedInputs}
            onFix={() => {
              fixNext();
              openInfo();
            }}
          />
        ) : undefined
      }
    />
  );
};
