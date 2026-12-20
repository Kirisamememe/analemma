import type { ApiClient } from "@/api/api-types";
import {
  type ImageText,
  toImageText,
} from "@/features/images/detail/logic/image-text";
import { saveImage } from "@/features/images/detail/queries/image-actions";
import { changeImageTag } from "@/features/images/tags/queries/change-image-tag";
import { loadImage } from "@/queries/image-query";
import type { AttachedTag } from "@/queries/tags-query";

/** 画像を送った後に入力するタイトルと説明。 */
export type UploadText = Pick<ImageText, "title" | "description">;

/** 画像追加の入力。 */
export type UploadMetadata = UploadText & {
  /** この画像に付けるタグ。 */
  readonly tags: readonly AttachedTag[];
};

type MetadataChange = {
  /** 画像の ID。 */
  readonly imageId: string;
  /** 画面で残りの保存を続けるか。 */
  readonly isActive: () => boolean;
  /** 変更した欄。 */
  readonly changes: Partial<UploadText>;
  /** 入力で変更したタグと保存する状態。 */
  readonly tagChanges?: ReadonlyMap<string, boolean>;
};

/** 最新の画像に、送り終えた画像のフォームで変更した欄を反映する。 */
export const saveUploadMetadata = async (
  api: ApiClient,
  { imageId: id, changes, tagChanges, isActive }: MetadataChange,
) => {
  const latest = await loadImage(api, id);

  if (latest._tag === "Failed") return { _tag: "NotFound" } as const;

  if (!isActive()) return { _tag: "Stopped" } as const;

  const existing = new Set(latest.data.tags.map((tag) => tag.id));

  const writes = [...(tagChanges ?? [])].filter(
    ([tagId, assigned]) => existing.has(tagId) !== assigned,
  );

  const results = await Promise.allSettled(
    writes.map(([tagId, assigned]) =>
      changeImageTag(api, { id, tagId, assigned }),
    ),
  );

  for (const result of results) {
    if (result.status === "rejected") throw result.reason;

    if (result.value._tag === "Failed") return { _tag: "TagGone" } as const;
  }

  if (!isActive()) return { _tag: "Stopped" } as const;

  if (Object.keys(changes).length === 0) {
    return { _tag: "Saved", image: latest.data } as const;
  }

  return saveImage(api, {
    id,
    values: { ...toImageText(latest.data), ...changes },
  });
};
