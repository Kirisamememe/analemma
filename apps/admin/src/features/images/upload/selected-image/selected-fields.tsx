import { type ReactNode, useCallback, useSyncExternalStore } from "react";

import { Separator } from "@analemma/ui/primitives/separator";

import type { useUploadDialog } from "../hooks/use-upload-dialog";
import type { ImageUpload } from "../logic/image-uploads";
import { UploadImageFields } from "./upload-image-fields";

import { ImageTagEditor } from "@/features/images/tags/image-tag-editor";
import type { AttachedTag } from "@/features/images/tags/queries/change-image-tag";

type SelectedFieldsProps = {
  /** 入力中の画像。 */
  upload: ImageUpload;
  /** 原稿を読み書きする先。 */
  metadata: ReturnType<typeof useUploadDialog>["metadata"];
};

/** 選択中の画像のタイトルと説明の入力欄。 */
export const SelectedFields = ({
  upload,
  metadata,
}: SelectedFieldsProps): ReactNode => {
  const values = useSyncExternalStore(metadata.subscribe, () =>
    metadata.draft(upload.id),
  );

  const onChange = useCallback(
    (changes: Parameters<typeof metadata.change>[1]) => {
      metadata.change(upload.id, changes);
    },
    [metadata, upload.id],
  );

  if (
    (upload.status === "too-large" || upload.status === "unsupported") &&
    !metadata.hasChanges(upload.id)
  ) {
    return null;
  }

  const changeDraft = (tag: AttachedTag, assigned: boolean): void => {
    const tags = metadata
      .draft(upload.id)
      .tags.filter(({ id }) => id !== tag.id);

    metadata.change(upload.id, { tags: assigned ? [...tags, tag] : tags });
  };

  return (
    <>
      <Separator />
      <UploadImageFields
        values={values}
        tags={
          <ImageTagEditor
            key={upload.id}
            target={{ changeDraft }}
            selected={values.tags}
            isReadOnly={metadata.isSaving}
          />
        }
        isReadOnly={metadata.isSaving}
        onChange={onChange}
      />
    </>
  );
};
