import type { ReactNode, Ref } from "react";

import { Stack, Text } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button } from "@analemma/ui/primitives/button";
import { NecessityBadge } from "@analemma/ui/primitives/form-fields";
import { Icon, MediaLabel } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";

import { useImageOverlay } from "./hooks/use-image-overlay";
import { ImageFieldNotice } from "./image-field-notice";

import { toSrcSet } from "@/components/images/logic/delivery-image";
import { toImageStatusView } from "@/components/images/logic/image-status";
import { useTranslate } from "@/i18n/use-translate";
import type { ImageSummary } from "@/queries/images-query";

const preview = tv({
  slots: {
    frame: "w-full min-w-0",
    image: [
      "col-start-1 row-start-1 block h-auto min-h-full",
      "max-h-field-image w-full object-cover",
    ],
    overlay: "flex min-w-0 gap-2",
    controls: "flex items-center gap-2",
    action: "",
    caption: "flex max-w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1",
  },
  variants: {
    mode: {
      empty: {
        frame: "grid justify-items-start",
      },
      state: {
        frame: [
          "flex flex-col items-center gap-4 text-center",
          "rounded-control bg-surface-sunken px-4 py-6 edge-outer md:max-w-80",
        ],
        controls: "flex-wrap justify-center",
        caption: "justify-center",
      },
      image: {
        frame: "group grid overflow-clip rounded-control md:max-w-80",
        overlay: [
          "relative col-start-1 row-start-1 flex min-w-0 flex-col",
          "justify-between gap-2 scheme-dark",
          "motion-safe:transition-opacity motion-safe:duration-normal motion-safe:ease-standard",
          "pointer-events-none opacity-0 group-has-focus-visible:pointer-events-auto group-has-focus-visible:opacity-100",
        ],
        controls: "justify-between p-2",
        action: [
          "rounded-full bg-scrim/60 text-on-media backdrop-blur-media",
          "has-focus-visible:bg-scrim/80 has-focus-visible:focus-ring-inset",
        ],
        caption: [
          "w-full image-caption-background px-3 pt-4 pb-2 text-on-media",
          "motion-safe:translate-y-1 motion-safe:transition-transform motion-safe:duration-normal motion-safe:ease-standard",
          "motion-safe:group-has-focus-visible:translate-y-0",
        ],
      },
    },
    open: {
      true: {
        overlay: "pointer-events-auto opacity-100",
        caption: "motion-safe:translate-y-0",
      },
    },
  },
});

type ImageFieldPanelProps = {
  /** 項目のラベル。 */
  label: string;
  /** 必須の項目か。 */
  required: boolean;
  /** 入力エラーの文言。 */
  error?: string | undefined;
  /** 入力エラーの ID。 */
  errorId: string;
  /** 画像を選択済みか。 */
  selected: boolean;
  /** 取得できた画像。 */
  image?: ImageSummary | undefined;
  /** 画像の取得状態の案内。 */
  status?: ReactNode;
  /** 操作の対象を表す項目の名前。 */
  target: string;
  /** 画像を選ぶボタンの参照。 */
  trigger?: Ref<HTMLButtonElement>;
  /** 画像一覧を開く操作。 */
  onChoose: () => void;
  /** 項目の画像を外す操作。 */
  onRemove: () => void;
};

/** 画像と、その画像に対する操作を示す入力欄。 */
export const ImageFieldPanel = ({
  label,
  required,
  error,
  errorId,
  selected,
  image,
  status,
  target,
  trigger = null,
  onChoose,
  onRemove,
}: ImageFieldPanelProps): ReactNode => {
  const t = useTranslate();
  const [smallest] = image?.deliveryImages ?? [];

  const mode = selected
    ? smallest === undefined
      ? "state"
      : "image"
    : "empty";

  const chooseLabel = t(
    selected ? "pageModuleEditor.replaceImage" : "pageModuleEditor.chooseImage",
  );

  const removeLabel = t("pageModuleEditor.removeImage");

  const actionName = (action: string) =>
    t("pageModuleEditor.imageAction", { action, target });

  const name = image?.title ?? image?.alt ?? t("imageDetail.untitled");
  const { frame, hover, leave, press, reveal, blur, open } = useImageOverlay();
  const style = preview({ mode, open: mode === "image" && open });
  const describedBy = error === undefined ? undefined : errorId;

  const chooseButton =
    mode === "image" ? (
      <Button
        ref={trigger}
        tone="quiet"
        size="md"
        rounded="full"
        icon="arrow-left-right"
        aria-label={actionName(chooseLabel)}
        aria-describedby={describedBy}
        onPress={onChoose}
      />
    ) : (
      <Button
        ref={trigger}
        tone="secondary"
        size={mode === "state" ? "sm" : "md"}
        aria-label={actionName(chooseLabel)}
        aria-describedby={describedBy}
        onPress={onChoose}
      >
        <Icon
          name={mode === "state" ? "arrow-left-right" : "image"}
          size="sm"
        />
        {chooseLabel}
      </Button>
    );

  const canRemove = selected && !required;

  const removeButton =
    mode === "image" ? (
      <Button
        tone="quiet"
        size="md"
        rounded="full"
        icon="x"
        aria-label={actionName(removeLabel)}
        onPress={onRemove}
      />
    ) : (
      <Button
        tone="secondary"
        size="sm"
        aria-label={actionName(removeLabel)}
        onPress={onRemove}
      >
        <Icon name="x" size="sm" />
        {removeLabel}
      </Button>
    );

  const chooseTitle = mode === "image" ? chooseLabel : undefined;
  const removeTitle = mode === "image" ? removeLabel : undefined;

  const buttons = (
    <div className={style.controls()}>
      <div className={style.action()} title={chooseTitle}>
        {chooseButton}
      </div>
      {canRemove && (
        <div className={style.action()} title={removeTitle}>
          {removeButton}
        </div>
      )}
    </div>
  );

  const view = image && toImageStatusView(image.status);
  const missing = smallest === undefined ? view : undefined;

  const statusLabel =
    view?.badge !== undefined &&
    (smallest === undefined ? (
      <Badge tone={view.tone}>{t(view.badge)}</Badge>
    ) : (
      <MediaLabel>{t(view.badge)}</MediaLabel>
    ));

  const caption = image && (
    <div className={style.caption()}>
      <div className="line-clamp-2 min-w-0" title={name}>
        <Text variant="label">{name}</Text>
      </div>
      {statusLabel}
    </div>
  );

  const stateBody = missing ? (
    <ImageFieldNotice
      isPending={missing.isPending}
      message={t(missing.missing)}
      caption={caption}
    />
  ) : status !== undefined && status !== false ? (
    <div className="w-full">{status}</div>
  ) : (
    <ImageFieldNotice message={t("pageModuleEditor.missingImage")} />
  );

  const previewImage = smallest && image && (
    <img
      alt={image.alt ?? ""}
      className={style.image()}
      decoding="async"
      height={smallest.height}
      sizes="(min-width: 48rem) 20rem, 100vw"
      src={smallest.url}
      srcSet={toSrcSet(image.deliveryImages)}
      width={smallest.width}
    />
  );

  const necessity = required ? "required" : "optional";

  return (
    <fieldset
      className="min-w-0"
      data-invalid={error === undefined ? undefined : true}
      aria-describedby={describedBy}
    >
      <legend className="max-w-full pb-1.5">
        <span className="flex flex-wrap items-center gap-2">
          <Text as="span" variant="label">
            {label}
          </Text>
          <NecessityBadge isSpoken necessity={necessity}>
            {t(`ui.${necessity}`)}
          </NecessityBadge>
        </span>
      </legend>
      <Stack gap={1.5}>
        <div
          className={style.frame()}
          ref={frame}
          onPointerEnter={smallest && hover}
          onPointerLeave={smallest && leave}
          onPointerDownCapture={smallest && press}
          onClickCapture={smallest && reveal}
          onBlur={smallest && blur}
        >
          {previewImage}
          {mode === "state" && stateBody}
          <div className={style.overlay()}>
            {buttons}
            {mode === "image" && caption}
          </div>
        </div>
        {error !== undefined && (
          <div role="alert" id={errorId}>
            <Text tone="danger" variant="caption">
              {error}
            </Text>
          </div>
        )}
      </Stack>
    </fieldset>
  );
};
