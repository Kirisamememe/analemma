import type { ReactNode } from "react";

import { UploadTextField } from "./upload-text-field";

import type { ImageText } from "@/features/images/detail/logic/image-text";
import { UploadFieldsSection } from "@/features/images/ui/upload/upload-fields-section";

type Values = Pick<ImageText, "title" | "description">;

type UploadImageFieldsProps = {
  /** 選択した画像の現在の入力値。 */
  values: Values;
  /** タイトルの下に置くタグの選択欄。 */
  tags?: ReactNode;
  /** 保存中で入力を保つか。 */
  isReadOnly: boolean;
  /** 管理者が書き換えた欄の新しい値を渡す先。 */
  onChange: (changes: Partial<Values>) => void;
};

/** 選択した画像のタイトルと説明の入力欄。 */
export const UploadImageFields = ({
  values,
  tags,
  isReadOnly,
  onChange,
}: UploadImageFieldsProps): ReactNode => (
  <UploadFieldsSection>
    <UploadTextField
      name="title"
      value={values.title}
      isReadOnly={isReadOnly}
      onChange={onChange}
    />
    {tags}
    <UploadTextField
      name="description"
      value={values.description}
      isReadOnly={isReadOnly}
      onChange={onChange}
    />
  </UploadFieldsSection>
);
