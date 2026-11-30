import { type ReactNode, useRef } from "react";

import { Stack, Text } from "@analemma/ui/layout";
import { TagPopover } from "@analemma/ui/primitives/collections/tag-popover";
import { useFailureToast } from "@analemma/ui/primitives/overlays";

import {
  changePhotoTag,
  DRAFT_TAG_KEY,
  type PhotoTag,
} from "./queries/change-photo-tag";
import { RemovableTag } from "./removable-tag";
import { TagPicker } from "./tag-picker";

import { useAppContext } from "@/api/app-context";
import {
  useApiCache,
  useApiMutation,
  useApiQuery,
} from "@/api/server-state/server-state";
import { QueryContent } from "@/components/query-content";
import { LibraryBand } from "@/features/images/ui/tags/library-band";
import { useTranslate } from "@/i18n/use-translate";
import {
  createImageTag,
  imageTagsQueryKey,
  invalidateImageTags,
  loadImageTags,
} from "@/queries/image-tags-query";

type Target =
  | Readonly<Record<"imageId", string>>
  | Readonly<Record<"changeDraft", (tag: PhotoTag, assigned: boolean) => void>>;

/** 画像のタグを選ぶ欄に渡す値。 */
type EditorProps = {
  /** 変更する画像か、アップロード中の入力の保管先。 */
  target: Target;
  /** この画像のタグ。 */
  selected: readonly PhotoTag[];
  /** 入力を保っている間、変更を止めるか。 */
  isReadOnly?: boolean;
};

type Action =
  | (Pick<PhotoTag, "name"> & {
      /** 作成したタグを画像に付けたことを知らせる。 */
      readonly onAssigned: () => void;
    })
  | {
      /** 変更するタグ。 */
      readonly tag: PhotoTag;
      /** この画像に付けるか。 */
      readonly assigned: boolean;
    };

/** タグを付ける入口と、付けたタグを server が返す順に表示する。 */
export const PhotoTagEditor = ({
  target,
  selected,
  isReadOnly = false,
}: EditorProps): ReactNode => {
  const t = useTranslate();
  const add = useRef<HTMLButtonElement>(null);
  const { api } = useAppContext();
  const cache = useApiCache();
  const failure = useFailureToast();

  const query = useApiQuery({
    key: imageTagsQueryKey(),
    load: () => loadImageTags(api),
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
      let tag: PhotoTag;

      if ("tag" in action) tag = action.tag;
      else {
        const created = await createImageTag(api, action.name);

        if (created._tag === "Failed") return "photoTags.nameTaken" as const;

        tag = created.data;
      }

      const attach = "assigned" in action ? action.assigned : true;

      if ("changeDraft" in target) target.changeDraft(tag, attach);
      else {
        const changed = await changePhotoTag(api, {
          id: target.imageId,
          tagId: tag.id,
          assigned: attach,
        });

        if (changed._tag === "Failed") return "photoTags.gone" as const;
      }

      return undefined;
    },
    onSuccess: async (error, action) => {
      if (error !== undefined) failure.show(t(error));
      else if ("name" in action) action.onAssigned();

      if ("imageId" in target || "name" in action) {
        await invalidateImageTags(cache);
      }
    },
    onError: () => {
      failure.show(t("photoTags.changeFailed"));
      void invalidateImageTags(cache);
    },
  });

  const { close } = failure;
  const { mutate } = edit;
  const changeDraft = "changeDraft" in target ? target.changeDraft : undefined;

  const change = (tag: PhotoTag, attach: boolean): void => {
    close();

    if (changeDraft) changeDraft(tag, attach);
    else mutate({ tag, assigned: attach });
  };

  const disabled = isReadOnly || edit.isPending;

  return (
    <Stack gap={2}>
      <Text variant="label">{t("photoTags.label")}</Text>
      <LibraryBand variant="tagControls">
        <TagPopover
          dark={"imageId" in target}
          isDisabled={isReadOnly}
          triggerRef={add}
          label={t("photoTags.add")}
          title={t("photoTags.title")}
          trigger="add"
        >
          <QueryContent
            query={query}
            loading="list"
            failedTitle={t("photoTags.loadFailed")}
            level={3}
          >
            {({ tags }) => (
              <TagPicker
                tags={tags}
                selected={assigned}
                isDisabled={disabled}
                onChange={change}
                onCreate={(name, onAssigned) => {
                  failure.close();
                  edit.mutate({ name, onAssigned });
                }}
              />
            )}
          </QueryContent>
        </TagPopover>
        {assigned.map((tag) => (
          <RemovableTag
            key={tag.id}
            id={tag.id}
            name={tag.name}
            isDisabled={disabled}
            removeLabel={t("photoTags.remove", { name: tag.name })}
            focusRef={add}
            onRemove={change}
          />
        ))}
      </LibraryBand>
    </Stack>
  );
};
