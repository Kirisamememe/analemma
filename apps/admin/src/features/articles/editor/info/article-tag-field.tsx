import type { ReactNode } from "react";

import { useAppContext } from "@/api/app-context";
import { useApiCache } from "@/api/server-state/server-state";
import { useTagEdit } from "@/components/tags/hooks/use-tag-edit";
import { TagEditor } from "@/components/tags/tag-editor";
import { changeAttachedTags } from "@/features/articles/editor/logic/attached-tags";
import { useValueStore } from "@/features/articles/hooks/use-value-store";
import {
  changeArticleTag,
  refreshArticleTags,
} from "@/features/articles/queries/article-tags";
import { ArticleTagFieldset } from "@/features/articles/ui/editor/article-tag-fieldset";
import type { WritableValue } from "@/features/articles/value-store";
import { useTranslate } from "@/i18n/use-translate";
import type { AttachedTag } from "@/queries/tags-query";

/** 記事のタグの欄に渡す値。 */
type Props = {
  /** タグを付け外しする記事の ID。 */
  articleId: string;
  /** 記事に付いているタグの store。 */
  tags: WritableValue<AttachedTag[]>;
};

/** 記事に固定タグと普通のタグを付け外しし、記事の保存とは別に、すぐ server へ送る。 */
export const ArticleTagField = ({ articleId, tags }: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const cache = useApiCache();
  const attached = useValueStore(tags.store);

  const edit = useTagEdit({
    key: ["admin", "articles", "tags", articleId],
    scope: `article-tags:${articleId}`,
    target: `article:${articleId}`,
    apply: async (tag, assigned) => {
      const changed = await changeArticleTag(api, {
        id: articleId,
        tagId: tag.id,
        assigned,
      });

      if (changed._tag === "Failed") return "articles.editor.tags.gone";

      tags.set(changeAttachedTags(tags.store.get(), { tag, assigned }));

      return undefined;
    },
    refresh: () => refreshArticleTags(cache),
  });

  const change = (tag: AttachedTag, assigned: boolean): void => {
    edit.change(tag, assigned);
  };

  return (
    <ArticleTagFieldset
      hint={t("articles.editor.tags.hint")}
      label={t("tagEditor.label")}
      optionalLabel={t("ui.optional")}
    >
      <TagEditor
        isPending={edit.isPending}
        isReadOnly={false}
        marksPinned
        material="articles"
        removeLabel={(name) => t("articles.editor.tags.remove", { name })}
        selected={attached}
        title={t("articles.editor.tags.title")}
        onChange={change}
        onCreate={edit.create}
      />
    </ArticleTagFieldset>
  );
};
