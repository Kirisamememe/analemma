import type { ReactNode } from "react";

import { Cluster, Stack, Text } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button } from "@analemma/ui/primitives/button";
import { ActionListRow } from "@analemma/ui/primitives/collections";
import { useShowToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { setPublication } from "@/features/fixed-pages/list/queries/fixed-page-actions";
import {
  FIXED_PAGES_QUERY_KEY,
  type FixedPageSummary,
} from "@/features/fixed-pages/queries/fixed-pages-query";
import { formatDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

const DONE = {
  Published: "fixedPages.publishDone",
  Unpublished: "fixedPages.unpublishDone",
  NotFound: "fixedPages.gone",
} as const;

/** 固定ページの一覧の1行に渡す値。 */
type FixedPageRowProps = {
  /** 行の固定ページ。 */
  page: FixedPageSummary;
  /** 種類のラベル。 */
  kindLabel: string;
  /** 編集の画面を開く関数。 */
  onEdit: (id: string) => void;
};

/** 固定ページの一覧の1行(タイトル・公開状態・slug・種類・更新日時と、操作)。 */
export const FixedPageRow = ({
  page,
  kindLabel,
  onEdit,
}: FixedPageRowProps): ReactNode => {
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
      await refresh(FIXED_PAGES_QUERY_KEY);
      showToast({
        tone: _tag === "NotFound" ? "danger" : "success",
        message: t(DONE[_tag], { title }),
      });
    },
    onError: () => {
      void refresh(FIXED_PAGES_QUERY_KEY); // 変えられてから応答だけが失敗したときも、一覧を合わせる
      showToast({
        tone: "danger",
        message: t("fixedPages.publicationFailed", { title }),
      });
    },
  });

  return (
    <ActionListRow card>
      <Stack gap={1}>
        <Cluster gap={2}>
          <Text as="span" variant="label">
            {title}
          </Text>
          <Badge tone={page.published ? "success" : "neutral"}>
            {t(
              page.published
                ? "fixedPages.published"
                : "fixedPages.unpublished",
            )}
          </Badge>
        </Cluster>
        <Text tone="muted" variant="caption">
          {t("fixedPages.details", {
            slug: page.slug,
            kind: kindLabel,
            updated: formatDateTime(locale, page.updatedAt),
          })}
        </Text>
      </Stack>
      <Cluster gap={2}>
        <Button
          aria-label={t("fixedPages.editPage", { title })}
          onPress={() => {
            onEdit(page.id);
          }}
          size="sm"
        >
          {t("fixedPages.edit")}
        </Button>
        <Button
          aria-label={t(
            page.published
              ? "fixedPages.unpublishPage"
              : "fixedPages.publishPage",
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
          {t(page.published ? "fixedPages.unpublish" : "fixedPages.publish")}
        </Button>
      </Cluster>
    </ActionListRow>
  );
};
