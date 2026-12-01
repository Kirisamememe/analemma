import { type ReactNode, useRef, useState } from "react";

import { Stack } from "@analemma/ui/layout";
import { Announcement, EmptyState } from "@analemma/ui/patterns";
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

type PendingPin = {
  /** 固定を送信中のタグの ID。 */
  readonly id: string;
  /** 固定を送信中のタグの名前。 */
  readonly name: string;
};

type PinnedAnnouncement = {
  /** 固定が完了したタグの名前。 */
  readonly name: string;
  /** 同じタグを固定し直したときも読み上げを更新するための連番。 */
  readonly revision: number;
};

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

  const [pinnedAnnouncement, setPinnedAnnouncement] =
    useState<PinnedAnnouncement>();

  const pendingPin = useRef<PendingPin | null>(null);

  const focusAfterPin = useRef<string | null>(null);
  const focusAfterRollback = useRef<string | null>(null);
  const pinnedRowElement = useRef<HTMLElement | null>(null);

  const { pending, isUpdating, pin, reorder } = useTagPin({
    onPinSucceeded: (id) => {
      if (pendingPin.current?.id !== id) return;

      const { name } = pendingPin.current;
      pendingPin.current = null;
      pinnedRowElement.current = null;
      setPinnedAnnouncement((previous) => ({
        name,
        revision: (previous?.revision ?? 0) + 1,
      }));
    },
    onPinFailed: (id) => {
      if (pendingPin.current?.id === id) pendingPin.current = null;

      if (focusAfterPin.current === id) focusAfterPin.current = null;

      const row = pinnedRowElement.current;
      pinnedRowElement.current = null;

      if (row?.contains(document.activeElement) === true) {
        focusAfterRollback.current = id;
      }
    },
  });

  const open = (next: TagEdit): void => {
    setEdit(next);
    setOpened(true);
    setVisit((previous) => previous + 1);
  };

  const handlePin = (id: string, name: string): void => {
    if (isUpdating) return;

    pendingPin.current = { id, name };
    focusAfterPin.current = id;
    focusAfterRollback.current = null;
    pinnedRowElement.current = null;
    pin(id);
  };

  const handlePinnedRef = (
    id: string,
    element: HTMLButtonElement | null,
  ): void => {
    if (
      element === null ||
      !element.isConnected ||
      focusAfterPin.current !== id
    ) {
      return;
    }

    focusAfterPin.current = null;
    queueMicrotask(() => {
      const row = element.closest('[role="row"]');
      const target = row instanceof HTMLElement ? row : element;
      pinnedRowElement.current = target;

      if (target.isConnected) target.focus();
    });
  };

  const handleRegularPinRef = (
    id: string,
    element: HTMLButtonElement | null,
  ): void => {
    if (
      element === null ||
      !element.isConnected ||
      focusAfterRollback.current !== id
    ) {
      return;
    }

    focusAfterRollback.current = null;
    queueMicrotask(() => {
      if (!element.isConnected) return;

      if (!element.disabled) {
        element.focus();
        return;
      }

      requestAnimationFrame(() => {
        if (element.isConnected && !element.disabled) element.focus();
      });
    });
  };

  const tags = query._tag === "Loaded" ? query.data.tags : [];
  const displayed = applyTagChange(tags, pending);
  const pinningTagId = pending?.kind === "pin" ? pending.id : undefined;

  const pinnedNotice =
    pinnedAnnouncement === undefined
      ? undefined
      : t("tagManager.pinned", { name: pinnedAnnouncement.name });

  return (
    <FocusScope>
      <Stack gap={4}>
        <Announcement revision={pinnedAnnouncement?.revision ?? 0}>
          {pinnedNotice}
        </Announcement>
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
                  onPin={handlePin}
                  onPinnedRef={handlePinnedRef}
                  onRegularPinRef={handleRegularPinRef}
                  onReorder={reorder}
                  pinningTagId={pinningTagId}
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
