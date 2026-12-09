import { type ReactNode, useRef } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Popover, useToast } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import {
  changeImageTag,
  DRAFT_TAG_KEY,
  type AttachedTag,
} from "./queries/change-image-tag";
import { RemovableTag } from "./removable-tag";
import { TagPicker } from "./tag-picker";

import { useAppContext } from "@/api/app-context";
import {
  useApiCache,
  useApiMutation,
  useApiQuery,
} from "@/api/server-state/server-state";
import { toastId } from "@/components/logic/toast-id";
import { QueryContent } from "@/components/query-content";
import { ImageTagPopoverBody } from "@/features/images/ui/tags/image-tag-popover-body";
import { useTranslate } from "@/i18n/use-translate";
import {
  createTag,
  tagsQueryKey,
  invalidateTags,
  loadTags,
} from "@/queries/tags-query";

type Target =
  | Readonly<Record<"imageId", string>>
  | Readonly<
      Record<"changeDraft", (tag: AttachedTag, assigned: boolean) => void>
    >;

/** 画像のタグを選ぶ欄に渡す値。 */
type Props = {
  /** 変更する画像か、アップロード中の入力の保管先。 */
  target: Target;
  /** この画像のタグ。 */
  selected: readonly AttachedTag[];
  /** 入力を保っている間、変更を止めるか。 */
  isReadOnly?: boolean;
};

type Action =
  | (Pick<AttachedTag, "name"> & {
      /** 作成したタグを画像に付けたことを知らせる。 */
      readonly onAssigned: () => void;
    })
  | {
      /** 変更するタグ。 */
      readonly tag: AttachedTag;
      /** この画像に付けるか。 */
      readonly assigned: boolean;
    };

/** タグを付ける入口と、付けたタグを server が返す順に表示する。 */
export const ImageTagEditor = ({
  target,
  selected,
  isReadOnly = false,
}: Props): ReactNode => {
  const t = useTranslate();
  const add = useRef<HTMLButtonElement>(null);
  const { api } = useAppContext();
  const cache = useApiCache();
  const toast = useToast();

  const failureToastId = toastId(
    "image-tag-editor",
    "imageId" in target ? target.imageId : "draft",
  );

  const query = useApiQuery({
    key: tagsQueryKey(),
    load: () => loadTags(api),
  });

  const catalog = query._tag === "Loaded" ? query.data.tags : [];
  const ids = new Set(selected.map((tag) => tag.id));

  const assigned = [
    ...catalog.filter((tag) => ids.has(tag.id)),
    ...selected.filter((tag) => !catalog.some(({ id }) => id === tag.id)),
  ];

  const edit = useApiMutation({
    key:
      "imageId" in target
        ? ["admin", "images", "tags", target.imageId]
        : DRAFT_TAG_KEY,
    ...("imageId" in target && { scope: `image:${target.imageId}` }),
    send: async (action: Action) => {
      let tag: AttachedTag;

      if ("tag" in action) tag = action.tag;
      else {
        const created = await createTag(api, action.name);

        if (created._tag === "Failed") {
          return "imageTagEditor.nameTaken" as const;
        }

        tag = created.data;
      }

      const attach = "assigned" in action ? action.assigned : true;

      if ("changeDraft" in target) target.changeDraft(tag, attach);
      else {
        const changed = await changeImageTag(api, {
          id: target.imageId,
          tagId: tag.id,
          assigned: attach,
        });

        if (changed._tag === "Failed") return "imageTagEditor.gone" as const;
      }

      return undefined;
    },
    onSuccess: async (error, action) => {
      if (error !== undefined) {
        toast.show({
          id: failureToastId,
          tone: "danger",
          message: t(error),
        });
      } else if ("name" in action) action.onAssigned();

      if ("imageId" in target || "name" in action) {
        await invalidateTags(cache);
      }
    },
    onError: () => {
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("imageTagEditor.changeFailed"),
      });
      void invalidateTags(cache);
    },
  });

  const { mutate } = edit;
  const changeDraft = "changeDraft" in target ? target.changeDraft : undefined;

  const change = (tag: AttachedTag, attach: boolean): void => {
    toast.close(failureToastId);

    if (changeDraft) changeDraft(tag, attach);
    else mutate({ tag, assigned: attach });
  };

  const disabled = isReadOnly || edit.isPending;

  const picker = (
    <QueryContent
      query={query}
      loading="list"
      failedTitle={t("imageTagEditor.loadFailed")}
      level={3}
    >
      {({ tags }) => (
        <TagPicker
          tags={tags}
          selected={assigned}
          isDisabled={disabled}
          onChange={change}
          onCreate={(name, onAssigned) => {
            toast.close(failureToastId);
            edit.mutate({ name, onAssigned });
          }}
        />
      )}
    </QueryContent>
  );

  const addButton = (
    <Button
      ref={add}
      isDisabled={isReadOnly}
      size="sm"
      rounded="full"
      tone="secondary"
      aria-label={t("imageTagEditor.add")}
    >
      <Icon name="plus" />
    </Button>
  );

  return (
    <VStack gap={2}>
      <Text variant="label">{t("imageTagEditor.label")}</Text>
      <HStack align="start" gap={2}>
        <Popover
          dark={"imageId" in target}
          label={t("imageTagEditor.title")}
          placement="top start"
          shouldFlip={false}
          trigger={addButton}
          width="panel"
        >
          <ImageTagPopoverBody label={t("imageTagEditor.title")}>
            {picker}
          </ImageTagPopoverBody>
        </Popover>
        {assigned.map((tag) => (
          <RemovableTag
            key={tag.id}
            id={tag.id}
            name={tag.name}
            isDisabled={disabled}
            removeLabel={t("imageTagEditor.remove", { name: tag.name })}
            focusRef={add}
            onRemove={change}
          />
        ))}
      </HStack>
    </VStack>
  );
};
