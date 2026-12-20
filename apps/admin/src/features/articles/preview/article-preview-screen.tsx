import { type ReactNode, useState } from "react";

import { ArticlePreview } from "./article-preview";
import type { PreviewAccess } from "./logic/preview-access";

import { useValueStore } from "@/features/articles/editor/hooks/use-value-store";
import type { ArticleContent } from "@/features/articles/logic/article-content";
import { ArticleEditorLayout } from "@/features/articles/ui/editor/article-editor-layout";
import type { ValueStore } from "@/features/articles/value-store";
import type { AttachedTag } from "@/queries/tags-query";

/** プレビューの画面に渡す値。 */
type Props = Pick<PreviewAccess, "back" | "format"> & {
  /** 記事の公開状態。 */
  status: ReactNode;
  /** 今編集している内容を読む関数。 */
  read: () => ArticleContent;
  /** 記事に付いているタグの入れ物。 */
  tags: ValueStore<AttachedTag[]>;
};

/** 開いたときの書きかけを、編集の画面と同じ枠の中で、記事を読む形で出す画面。 */
export const ArticlePreviewScreen = ({
  back,
  format,
  status,
  read,
  tags,
}: Props): ReactNode => {
  const [content] = useState(read); // 出している間は編集できない

  return (
    <ArticleEditorLayout back={back} status={status}>
      <ArticlePreview
        content={content}
        format={format}
        tags={useValueStore(tags)}
      />
    </ArticleEditorLayout>
  );
};
