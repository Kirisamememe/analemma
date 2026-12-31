import { memo, type ReactNode } from "react";

import { useSaveDraftUnpublished } from "@/features/articles/list/hooks/use-save-draft-unpublished";
import { DraftCard } from "@/features/articles/ui/drafts/draft-card";
import { useTranslate } from "@/i18n/use-translate";
import type { DraftSummary } from "@/queries/articles-query";

type Props = {
  /** 出す下書き。 */
  draft: DraftSummary;
  /** 下書きを開く行き先。 */
  href: string;
  /** 下書きの一覧に1枚だけ置くか。 */
  wide: boolean;
  /** 固定タグの ID の集合。 */
  pinnedTagIds: ReadonlySet<string>;
  /** 下書きを削除してよいか確かめる関数。 */
  onDelete: (draft: DraftSummary) => void;
};

const DraftItemContent = ({
  draft,
  href,
  wide,
  pinnedTagIds,
  onDelete,
}: Props): ReactNode => {
  const t = useTranslate();
  const title = draft.title ?? t("articles.untitled");
  const saving = useSaveDraftUnpublished({ id: draft.id, title });

  return (
    <DraftCard
      draft={draft}
      href={href}
      isPending={saving.isPending}
      pinnedTagIds={pinnedTagIds}
      title={title}
      wide={wide}
      onDelete={() => {
        onDelete(draft);
      }}
      onSaveUnpublished={saving.save}
    />
  );
};

/** 下書きの一覧の1件(カードと、非公開として保存する操作)。 */
export const DraftItem = memo(DraftItemContent);
