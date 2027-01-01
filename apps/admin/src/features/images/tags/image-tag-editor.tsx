import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { changeImageTag, DRAFT_TAG_KEY } from "./queries/change-image-tag";

import { useAppContext } from "@/api/app-context";
import { useApiCache } from "@/api/server-state/server-state";
import { useTagEdit } from "@/components/tags/hooks/use-tag-edit";
import { TagEditor } from "@/components/tags/tag-editor";
import { refreshImageTags } from "@/features/images/queries/image-changes";
import { useTranslate } from "@/i18n/use-translate";
import type { AttachedTag } from "@/queries/tags-query";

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

/** 画像のタグを付け外しし、ビューアではその場で保存し、画像追加では入力の保管先に書く。 */
export const ImageTagEditor = ({
  target,
  selected,
  isReadOnly = false,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const cache = useApiCache();
  const imageId = "imageId" in target ? target.imageId : undefined;
  const changeDraft = "changeDraft" in target ? target.changeDraft : undefined;

  const edit = useTagEdit({
    key:
      imageId === undefined
        ? DRAFT_TAG_KEY
        : ["admin", "images", "tags", imageId],
    ...(imageId !== undefined && { scope: `image:${imageId}` }),
    target: imageId === undefined ? "image-draft" : `image:${imageId}`,
    apply: async (tag, assigned) => {
      if ("changeDraft" in target) {
        target.changeDraft(tag, assigned);

        return undefined;
      }

      const changed = await changeImageTag(api, {
        id: target.imageId,
        tagId: tag.id,
        assigned,
      });

      return changed._tag === "Failed" ? "imageTagEditor.gone" : undefined;
    },
    refresh: () => refreshImageTags(cache),
  });

  const change = (tag: AttachedTag, assigned: boolean): void => {
    if (changeDraft === undefined) edit.change(tag, assigned);
    else {
      edit.dismiss();
      changeDraft(tag, assigned);
    }
  };

  return (
    <VStack gap={2}>
      <Text variant="label">{t("tagEditor.label")}</Text>
      <TagEditor
        dark={imageId !== undefined}
        isPending={edit.isPending}
        isReadOnly={isReadOnly}
        material="images"
        removeLabel={(name) => t("imageTagEditor.remove", { name })}
        selected={selected}
        title={t("imageTagEditor.title")}
        onChange={change}
        onCreate={edit.create}
      />
    </VStack>
  );
};
