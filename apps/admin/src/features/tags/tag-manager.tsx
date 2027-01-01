import { type ReactNode, useState } from "react";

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
import { UnpinBlockedDialog } from "@/features/tags/dialogs/unpin-blocked-dialog";
import { TagPinContext } from "@/features/tags/hooks/tag-pin-context";
import { useTagPin } from "@/features/tags/hooks/use-tag-pin";
import { applyTagChange } from "@/features/tags/logic/apply-tag-change";
import {
  loadTagUsage,
  type TagEdit,
} from "@/features/tags/queries/manage-tags";
import { TagList } from "@/features/tags/tag-list";
import { useTranslate } from "@/i18n/use-translate";
import { TAG_USAGE_KEY } from "@/queries/tags-query";

type ToggleKind = "pin" | "unpin";

type ToggleAnnouncement = {
  /** 固定か解除か。 */
  readonly kind: ToggleKind;
  /** 完了したタグの名前。 */
  readonly name: string;
  /** 同じタグを続けて操作したときも読み上げを更新するための連番。 */
  readonly revision: number;
};

type BlockedUnpin = {
  /** 固定を外せなかったタグの名前(閉じる間も見出しに出す)。 */
  readonly name: string;
  /** Dialog を開いているか。 */
  readonly isOpen: boolean;
};

const QUERY_KEYS = [TAG_USAGE_KEY];

/** タグの一覧と、編集の Dialog。 */
export const TagManager = (): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const query = useApiQuery({
    key: TAG_USAGE_KEY,
    load: () => loadTagUsage(api),
  });

  const [edit, setEdit] = useState<TagEdit>();
  const [opened, setOpened] = useState(false);
  const [visit, setVisit] = useState(0);

  const [announcement, setAnnouncement] = useState<ToggleAnnouncement>();

  const [blocked, setBlocked] = useState<BlockedUnpin>();

  const { pending, isUpdating, pin, unpin, reorder } = useTagPin();

  const open = (next: TagEdit): void => {
    setEdit(next);
    setOpened(true);
    setVisit((previous) => previous + 1);
  };

  const announce = (kind: ToggleKind, name: string): void => {
    setAnnouncement((previous) => ({
      kind,
      name,
      revision: (previous?.revision ?? 0) + 1,
    }));
  };

  const handlePin = (id: string, name: string): void => {
    pin(id, () => {
      announce("pin", name);
    });
  };

  const handleUnpin = (id: string, name: string): void => {
    unpin(id, {
      onSucceeded: () => {
        announce("unpin", name);
      },
      onInUse: () => {
        setBlocked({ name, isOpen: true });
      },
    });
  };

  const tags = query._tag === "Loaded" ? query.data : [];
  const displayed = applyTagChange(tags, pending);

  const pinState = { isUpdating, pending };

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
        <RefreshFailureNotice keys={QUERY_KEYS} />
        <DashedButton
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
        {blocked && (
          <UnpinBlockedDialog
            name={blocked.name}
            isOpen={blocked.isOpen}
            onClose={() => {
              setBlocked({ ...blocked, isOpen: false });
            }}
          />
        )}
      </VStack>
    </FocusScope>
  );
};
