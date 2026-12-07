import type { ReactNode, Ref } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button } from "@analemma/ui/primitives/button";
import { useShowToast } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { ActionListRow } from "@/components/action-list/ui/action-list-row";
import { setPublication } from "@/features/page-modules/list/queries/page-module-actions";
import {
  PAGE_MODULES_QUERY_KEY,
  type PageModuleSummary,
} from "@/features/page-modules/queries/page-modules-query";
import { formatDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

const DONE = {
  Published: "pageModules.publishDone",
  Unpublished: "pageModules.unpublishDone",
  NotFound: "pageModules.gone",
} as const;

/** ページモジュールの一覧の1行に渡す値。 */
type Props = {
  /** 行のページモジュール。 */
  page: PageModuleSummary;
  /** 種類のラベル。 */
  kindLabel: string;
  /** 編集の画面を開く関数。 */
  onEdit: (id: string) => void;
  /** 編集ボタンの要素(focus を戻すときに使う)。 */
  editRef?: Ref<HTMLButtonElement> | undefined;
};

/** ページモジュールの一覧の1行(タイトル・公開状態・slug・種類・更新日時と、操作)。 */
export const PageModuleRow = ({
  page,
  kindLabel,
  onEdit,
  editRef,
}: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const showToast = useShowToast();
  const { refresh } = useApiCache();
  const { api } = useAppContext();
  const { title } = page;

  const publication = useApiMutation({
    send: () =>
      setPublication(api, { id: page.id, published: !page.published }),
    onSuccess: async ({ _tag }) => {
      await refresh(PAGE_MODULES_QUERY_KEY);
      showToast({
        tone: _tag === "NotFound" ? "danger" : "success",
        message: t(DONE[_tag], { title }),
      });
    },
    onError: () => {
      void refresh(PAGE_MODULES_QUERY_KEY); // 変えられてから応答だけが失敗したときも、一覧を合わせる
      showToast({
        tone: "danger",
        message: t("pageModules.publicationFailed", { title }),
      });
    },
  });

  return (
    <ActionListRow as="li">
      <VStack gap={1}>
        <HStack gap={2}>
          <Text as="span" variant="label">
            {title}
          </Text>
          <Badge tone={page.published ? "success" : "neutral"}>
            {t(
              page.published
                ? "pageModules.published"
                : "pageModules.unpublished",
            )}
          </Badge>
        </HStack>
        <Text tone="muted" variant="caption">
          {t("pageModules.details", {
            slug: page.slug,
            kind: kindLabel,
            updated: formatDateTime(locale, page.updatedAt),
          })}
        </Text>
      </VStack>
      <HStack gap={2}>
        <Button
          aria-label={t("pageModules.editPage", { title })}
          onPress={() => {
            onEdit(page.id);
          }}
          ref={editRef}
          size="sm"
        >
          {t("pageModules.edit")}
        </Button>
        <Button
          aria-label={t(
            page.published
              ? "pageModules.unpublishPage"
              : "pageModules.publishPage",
            { title },
          )}
          pendingLabel={t("ui.pending")}
          isPending={publication.isPending}
          onPress={() => {
            publication.mutate();
          }}
          size="sm"
          tone={page.published ? "secondary" : "primary"}
        >
          {t(page.published ? "pageModules.unpublish" : "pageModules.publish")}
        </Button>
      </HStack>
    </ActionListRow>
  );
};
