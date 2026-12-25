import { useContext, type ReactNode } from "react";
import { Button, SelectStateContext, SelectValue } from "react-aria-components";

import { fieldControl } from "@analemma/ui/primitives/form-fields/field-control";
import { Icon } from "@analemma/ui/primitives/graphics";
import { ListBoxPopover } from "@analemma/ui/primitives/overlays";
import { typography } from "@analemma/ui/typography";

/** Select の選択肢。 */
export type SelectOption = {
  /** 選択肢の値。 */
  readonly value: string;
  /** 選択肢のラベル。 */
  readonly label: string;
};

/** 選択の入力に渡す値。 */
export type SelectInputProps = {
  /** 選択肢。 */
  options: readonly SelectOption[];
  /** 何も選んでいないときに出す文言。 */
  placeholder: string;
  /** 必須でないときに足す、選ばない選択肢の文言。 */
  noneLabel: string;
  /** 選択が必須か。 */
  isRequired: boolean;
};

/** 選択のボタンと選択肢の一覧。 */
export const SelectInput = ({
  options,
  isRequired,
  placeholder,
  noneLabel,
}: SelectInputProps): ReactNode => {
  const state = useContext(SelectStateContext);

  const choices = isRequired
    ? options
    : [{ value: "", label: noneLabel }, ...options];

  return (
    <>
      <Button
        className={fieldControl({
          className: [
            "flex h-field items-center justify-between gap-2 px-3",
            typography({ role: "body" }),
          ],
        })}
        data-invalid={
          state?.displayValidation.isInvalid === true ? true : undefined
        }
      >
        <SelectValue className="min-w-0 flex-1 truncate text-start is-placeholder:text-fg-muted">
          {({ isPlaceholder, selectedText }) =>
            isPlaceholder ? placeholder : selectedText
          }
        </SelectValue>
        <span className="flex text-fg-muted">
          <Icon name="chevron-down" />
        </span>
      </Button>
      <ListBoxPopover options={choices} />
    </>
  );
};
