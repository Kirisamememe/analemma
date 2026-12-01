import { type ReactNode, useState } from "react";

import { Stack } from "@analemma/ui/layout";
import { EmptyState } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";
import { ActionList } from "@analemma/ui/primitives/collections";
import { Icon } from "@analemma/ui/primitives/graphics";
import { FocusScope } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { QueryContent } from "@/components/query-content";
import { EditTagDialog } from "@/features/tags/edit-tag-dialog";
import { useTagPin } from "@/features/tags/hooks/use-tag-pin";
import { applyTagChange } from "@/features/tags/logic/apply-tag-change";
import type { TagEdit } from "@/features/tags/queries/manage-tags";
import { TagList } from "@/features/tags/tag-list";
import { useTranslate } from "@/i18n/use-translate";
import { tagsQueryKey, loadTags } from "@/queries/tags-query";

/** タグの一覧と、編集の Dialog。 */
export const TagManager = (): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const query = useApiQuery({
    key: tagsQueryKey(),
    load: () => loadTags(api),
  });

  const [edit, setEdit] = useState<TagEdit>();
  const [opened, setOpened] = useState(false);
  const [visit, setVisit] = useState(0);
  const { pending, isUpdating, pin, reorder } = useTagPin();

  const open = (next: TagEdit): void => {
    setEdit(next);
    setOpened(true);
    setVisit((previous) => previous + 1);
  };

  const tags = query._tag === "Loaded" ? query.data.tags : [];
  const displayed = applyTagChange(tags, pending);

  return (
    <FocusScope>
      <Stack gap={4}>
        <ActionList as="div">
          <Button
            size="row"
            tone="dashed"
            onPress={() => {
              open({ kind: "create", name: "" });
            }}
          >
            <Icon name="plus" />
            {t("tagManager.add")}
          </Button>
          <QueryContent
            loading="list"
            level={2}
            query={query}
            failedTitle={t("tagManager.loadFailed")}
          >
            {() =>
              displayed.length === 0 ? (
                <EmptyState
                  description={t("tagManager.emptyDescription")}
                  icon="tag"
                  title={t("tagManager.emptyTitle")}
                />
              ) : (
                <TagList
                  isPinDisabled={isUpdating}
                  onEdit={open}
                  onPin={pin}
                  onReorder={reorder}
                  tags={displayed}
                />
              )
            }
          </QueryContent>
        </ActionList>
        {edit && (
          <EditTagDialog
            key={visit}
            edit={edit}
            tags={tags}
            isOpen={opened}
            onClose={() => {
              setOpened(false);
            }}
          />
        )}
      </Stack>
    </FocusScope>
  );
};
