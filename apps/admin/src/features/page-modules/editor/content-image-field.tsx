import type { ComponentProps, ReactNode } from "react";

import {
  useChangedLabel,
  useIsSubmitting,
  useServerError,
} from "@/components/forms";
import { ImageField } from "@/components/images/image-field";

type Props = Omit<
  ComponentProps<typeof ImageField>,
  "changedLabel" | "error" | "isDisabled"
> & {
  /** エラーを購読するフィールドの場所。 */
  name: string;
};

/** ページモジュールで画像を1枚選ぶフィールドに、server が返したエラーを添える。 */
export const ContentImageField = ({
  name,
  label,
  required,
  target,
  value,
  onChange,
}: Props): ReactNode => (
  <ImageField
    changedLabel={useChangedLabel(name)}
    error={useServerError(name)}
    isDisabled={useIsSubmitting()}
    label={label}
    required={required}
    target={target}
    value={value}
    onChange={onChange}
  />
);
