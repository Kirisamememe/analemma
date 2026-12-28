import { memo, type ReactNode } from "react";

import { usePublication } from "@/features/page-modules/publication/hooks/use-publication";
import { PublicationDialog } from "@/features/page-modules/publication/publication-dialog";
import type { PageModuleSummary } from "@/features/page-modules/queries/page-modules-query";
import { PageModuleCard } from "@/features/page-modules/ui/list/page-module-card";

/** ページモジュールの一覧の1件に渡す値。 */
type Props = {
  /** 出すページモジュール。 */
  pageModule: PageModuleSummary;
  /** 編集の画面の行き先。 */
  href: string;
  /** 最終更新日時の前に出す、種類のラベルか slug。 */
  detail: string;
  /** 最終更新日時を短く書くときに、今日とみなす日時。 */
  now: Date;
};

const PageModuleItemContent = ({
  pageModule: { id, title, published, updatedAt },
  href,
  detail,
  now,
}: Props): ReactNode => {
  const publication = usePublication({ id, title, published });

  return (
    <>
      <PageModuleCard
        detail={detail}
        href={href}
        isPending={publication.isPending}
        now={now}
        onTogglePublication={publication.ask}
        published={published}
        title={title}
        updatedAt={updatedAt}
      />
      <PublicationDialog publication={publication} title={title} />
    </>
  );
};

/** ページモジュールの一覧の1件(カードと、公開と非公開の操作)。 */
export const PageModuleItem = memo(PageModuleItemContent);
