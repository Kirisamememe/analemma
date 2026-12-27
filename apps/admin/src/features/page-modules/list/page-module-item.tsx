import { memo, type ReactNode } from "react";

import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { setPublication } from "@/features/page-modules/list/queries/page-module-actions";
import {
  PAGE_MODULES_QUERY_KEY,
  type PageModuleSummary,
} from "@/features/page-modules/queries/page-modules-query";
import { PageModuleCard } from "@/features/page-modules/ui/list/page-module-card";
import { useTranslate } from "@/i18n/use-translate";

const DONE = {
  Published: "pageModules.publishDone",
  Unpublished: "pageModules.unpublishDone",
} as const;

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
  const t = useTranslate();
  const toast = useToast();
  const failureToastId = `page-module-publication:${id}`;
  const { refresh } = useApiCache();
  const { api } = useAppContext();

  const publication = useApiMutation({
    send: () => setPublication(api, { id, published: !published }),
    onSuccess: async ({ _tag }) => {
      await refresh(PAGE_MODULES_QUERY_KEY);

      if (_tag === "NotFound") {
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t("pageModules.gone", { title }),
        });
      } else {
        toast.show({ tone: "success", message: t(DONE[_tag], { title }) });
      }
    },
    onError: () => {
      void refresh(PAGE_MODULES_QUERY_KEY); // 変えられてから応答だけが失敗したときも、一覧を合わせる
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("pageModules.publicationFailed", { title }),
      });
    },
  });

  return (
    <PageModuleCard
      detail={detail}
      href={href}
      isPending={publication.isPending}
      now={now}
      published={published}
      title={title}
      updatedAt={updatedAt}
      onTogglePublication={() => {
        toast.close(failureToastId);
        publication.mutate();
      }}
    />
  );
};

/** ページモジュールの一覧の1件(カードと、公開と非公開の操作)。 */
export const PageModuleItem = memo(PageModuleItemContent);
