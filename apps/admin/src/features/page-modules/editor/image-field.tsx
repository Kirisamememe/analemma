import { type ReactNode, useId } from "react";

import { Cluster, Text } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";

import { ImageFieldPanel } from "../ui/image-field-panel";
import { type ImageFieldInput, useImageField } from "./hooks/use-image-field";

import { useServerError } from "@/components/forms";
import { useImage } from "@/components/images/hooks/use-image";
import { ImagePicker } from "@/components/images/image-picker";
import { QueryContent } from "@/components/query-content";
import { useTranslate } from "@/i18n/use-translate";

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
  const t = useTranslate();
  const error = useServerError(name);

  const { open, trigger, retryRef, choose, remove, confirm, close } =
    useImageField(props);

  const errorId = useId();
  const query = useImage(value);

  const image =
    query._tag === "Loaded" && query.data._tag === "Succeeded"
      ? query.data.data
      : undefined;

  const isUnloaded = value !== null && image === undefined;

  return (
    <>
      <ImageFieldPanel
        label={label}
        required={required}
        error={error}
        errorId={errorId}
        selected={value !== null}
        image={image}
        status={
          isUnloaded && (
            <QueryContent
              query={query}
              level={3}
              loading="list"
              errorLayout="embedded"
              retryRef={retryRef}
              failedTitle={t("imageDetail.loadFailed")}
            >
              {() => (
                <Cluster gap={2}>
                  <Icon name="image-off" />
                  <Text>{t("pageModuleEditor.missingImage")}</Text>
                </Cluster>
              )}
            </QueryContent>
          )
        }
        target={target}
        trigger={trigger}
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
