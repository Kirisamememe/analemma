import { type ReactNode, useId } from "react";

import { useImage } from "./hooks/use-image";
import { type ImageFieldInput, useImageField } from "./hooks/use-image-field";
import { ImagePicker } from "./image-picker";
import { resolveImageFieldState } from "./logic/resolve-image-field-state";
import { ImageFieldPanel } from "./ui/field/image-field-panel";

type Props = ImageFieldInput & {
  /** フィールドのラベル。 */
  label: string;
  /** 必須のフィールドか。 */
  required: boolean;
  /** 操作するフィールドと、そこまでの group や repeat の要素名。 */
  target: string;
  /** 入力エラーの文言。 */
  error?: string | undefined;
  /** 値を変えたことを示す文言。 */
  changedLabel?: string | undefined;
  /** 画像を選ぶ・差し替える・外す操作を止めるか。 */
  isDisabled?: boolean | undefined;
};

/** 画像を1枚選ぶ・差し替える・外すフィールド。 */
export const ImageField = (props: Props): ReactNode => {
  const { label, required, target, error, isDisabled = false, value } = props;

  const { open, choose, remove, confirm, close } = useImageField(props);

  const errorId = useId();
  const query = useImage(value);
  const state = resolveImageFieldState(value, query);

  const image =
    query._tag === "Loaded" && query.data._tag === "Succeeded"
      ? query.data.data
      : undefined;

  return (
    <>
      <ImageFieldPanel
        changedLabel={props.changedLabel}
        label={label}
        required={required}
        error={error}
        errorId={errorId}
        isDisabled={isDisabled}
        state={state}
        target={target}
        onChoose={choose}
        onRemove={remove}
      />
      {open && (
        <ImagePicker
          mode="single"
          initialImage={image}
          onConfirm={confirm}
          onClose={close}
        />
      )}
    </>
  );
};
