import { type ReactNode, useRef, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Announcement } from "@analemma/ui/patterns";
import { Icon } from "@analemma/ui/primitives/graphics";
import { FocusScope } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { DashedButton } from "@/components/actions/ui/dashed-button";
import { QueryContent } from "@/components/query-content";
import { RefreshFailureNotice } from "@/components/states/refresh-failure-notice";
import { EmptyState } from "@/components/states/ui/empty-state";
import { EditTagDialog } from "@/features/tags/dialogs/edit-tag-dialog";
import { TagPinContext } from "@/features/tags/hooks/tag-pin-context";
import { useTagPin } from "@/features/tags/hooks/use-tag-pin";
import { applyTagChange } from "@/features/tags/logic/apply-tag-change";
import type { TagEdit } from "@/features/tags/queries/manage-tags";
import { TagList } from "@/features/tags/tag-list";
import { useTranslate } from "@/i18n/use-translate";
import { tagsQueryKey, loadTags } from "@/queries/tags-query";

type ToggleKind = "pin" | "unpin";

type PendingToggle = {
  /** 固定か解除か。 */
  readonly kind: ToggleKind;
  /** 送信中のタグの ID。 */
  readonly id: string;
  /** 送信中のタグの名前。 */
  readonly name: string;
};

type ToggleTarget = Pick<PendingToggle, "kind" | "id">;

type ToggleAnnouncement = {
  /** 固定か解除か。 */
  readonly kind: ToggleKind;
  /** 完了したタグの名前。 */
  readonly name: string;
  /** 同じタグを続けて操作したときも読み上げを更新するための連番。 */
  readonly revision: number;
};

const QUERY_KEYS = [tagsQueryKey()];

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

  const [announcement, setAnnouncement] = useState<ToggleAnnouncement>();

  const pendingToggle = useRef<PendingToggle | null>(null);
  const focusAfterToggle = useRef<ToggleTarget | null>(null);
  const focusAfterRollback = useRef<ToggleTarget | null>(null);
  const movedElement = useRef<HTMLElement | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  const { pending, isUpdating, pin, unpin, reorder } = useTagPin({
    onToggleSucceeded: (kind, id) => {
      if (
        pendingToggle.current?.kind !== kind ||
        pendingToggle.current.id !== id
      ) {
        return;
      }

      const { name } = pendingToggle.current;
      pendingToggle.current = null;
      movedElement.current = null;
      setAnnouncement((previous) => ({
        kind,
        name,
        revision: (previous?.revision ?? 0) + 1,
      }));
    },
    onToggleFailed: (kind, id) => {
      if (
        pendingToggle.current?.kind === kind &&
        pendingToggle.current.id === id
      ) {
        pendingToggle.current = null;
      }

      if (
        focusAfterToggle.current?.kind === kind &&
        focusAfterToggle.current.id === id
      ) {
        focusAfterToggle.current = null;
      }

      const target = movedElement.current;
      movedElement.current = null;

      if (target?.contains(document.activeElement) === true) {
        focusAfterRollback.current = { kind, id };
      }
    },
  });

  const open = (next: TagEdit): void => {
    setEdit(next);
    setOpened(true);
    setVisit((previous) => previous + 1);
  };

  const startToggle = (next: PendingToggle): void => {
    pendingToggle.current = next;
    focusAfterToggle.current = { kind: next.kind, id: next.id };
    focusAfterRollback.current = null;
    movedElement.current = null;
  };

  const handlePin = (id: string, name: string): void => {
    pin(id, () => {
      startToggle({ kind: "pin", id, name });
    });
  };

  const handleUnpin = (id: string, name: string): void => {
    unpin(id, () => {
      startToggle({ kind: "unpin", id, name }); // TODO: コレクション条件で使われていれば外せず知らせる
    });
  };

  const handlePinnedRef = (
    id: string,
    element: HTMLButtonElement | null,
  ): void => {
    if (element === null || !element.isConnected) return;

    const isPinTarget =
      focusAfterToggle.current?.kind === "pin" &&
      focusAfterToggle.current.id === id;

    const isUnpinRollback =
      focusAfterRollback.current?.kind === "unpin" &&
      focusAfterRollback.current.id === id;

    if (!isPinTarget && !isUnpinRollback) return;

    if (isPinTarget) focusAfterToggle.current = null;
    else focusAfterRollback.current = null;

    queueMicrotask(() => {
      const row = element.closest('[role="row"]');
      const target = row instanceof HTMLElement ? row : element;

      if (isPinTarget) movedElement.current = target;

      if (target.isConnected) target.focus();
    });
  };

  const handleRegularPinRef = (
    id: string,
    element: HTMLButtonElement | null,
  ): void => {
    if (element === null || !element.isConnected) return;

    const isUnpinTarget =
      focusAfterToggle.current?.kind === "unpin" &&
      focusAfterToggle.current.id === id;

    const isPinRollback =
      focusAfterRollback.current?.kind === "pin" &&
      focusAfterRollback.current.id === id;

    if (!isUnpinTarget && !isPinRollback) return;

    if (isUnpinTarget) focusAfterToggle.current = null;
    else focusAfterRollback.current = null;

    queueMicrotask(() => {
      if (!element.isConnected) return;

      if (isUnpinTarget) {
        movedElement.current = element;
        element.focus();

        return;
      }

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

  const pendingTagId =
    pending !== undefined && pending.kind !== "reorder"
      ? pending.id
      : undefined;

  const pinState = { isUpdating, pendingTagId };

  const toggleNotice =
    announcement === undefined
      ? undefined
      : t(
          announcement.kind === "pin"
            ? "tagManager.pinned"
            : "tagManager.unpinned",
          { name: announcement.name },
        );

  return (
    <FocusScope>
      <VStack gap={8}>
        <Announcement revision={announcement?.revision ?? 0}>
          {toggleNotice}
        </Announcement>
        <RefreshFailureNotice
          keys={QUERY_KEYS}
          onRestoreFocus={() => {
            addButton.current?.focus();
          }}
        />
        <DashedButton
          ref={addButton}
          onPress={() => {
            open({ kind: "create", name: "" });
          }}
        >
          <Icon name="plus" />
          {t("tagManager.add")}
        </DashedButton>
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
              <TagPinContext value={pinState}>
                <TagList
                  isPinDisabled={isUpdating}
                  onEdit={open}
                  onPin={handlePin}
                  onPinnedRef={handlePinnedRef}
                  onRegularPinRef={handleRegularPinRef}
                  onReorder={reorder}
                  onUnpin={handleUnpin}
                  tags={displayed}
                />
              </TagPinContext>
            )
          }
        </QueryContent>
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
      </VStack>
    </FocusScope>
  );
};
