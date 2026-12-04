import { type ReactNode, useId } from "react";

import { ImageFieldPanel } from "../ui/image-field-panel";
import { type ImageFieldInput, useImageField } from "./hooks/use-image-field";
import { resolveImageFieldState } from "./logic/resolve-image-field-state";

import { useServerError } from "@/components/forms";
import { useImage } from "@/components/images/hooks/use-image";
import { ImagePicker } from "@/components/images/image-picker";

type ImageFieldProps = ImageFieldInput & {
  /** 誤りを購読する項目の場所。 */
  name: string;
  /** 項目のラベル。 */
  label: string;
  /** 必須の項目か。 */
  required: boolean;
  /** 操作する項目と、そこまでの group や repeat の要素名。 */
  target: string;
};

/** ページモジュールで画像を1枚選ぶ項目。 */
export const ImageField = (props: ImageFieldProps): ReactNode => {
  const { name, label, required, target, value } = props;
  const error = useServerError(name);

  const { open, trigger, retryRef, choose, remove, confirm, close } =
    useImageField(props);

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
        label={label}
        required={required}
        error={error}
        errorId={errorId}
        state={state}
        target={target}
        trigger={trigger}
        retryRef={retryRef}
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
