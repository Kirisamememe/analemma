import type { ReactNode } from "react";

import {
  TextField,
  type TextFieldProps,
} from "@analemma/ui/primitives/form-fields";

import { useTranslate } from "@/i18n/use-translate";

type Props = Pick<TextFieldProps, "description" | "inputRef" | "maxLength"> & {
  /** 入力中のタグ名。 */
  value: string;
  /** 候補を検索する文字列を更新する。 */
  onChange: (value: string) => void;
};

/** タグの Popover で候補を探す入力欄。 */
export const TagSearchField = ({
  description,
  inputRef,
  maxLength,
  value,
  onChange,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <TextField
      description={description}
      inputRef={inputRef}
      maxLength={maxLength}
      name="tag-query"
      label={t("imageTagEditor.search")}
      placeholder={t("imageTagEditor.placeholder")}
      value={value}
      onChange={onChange}
    />
  );
};
