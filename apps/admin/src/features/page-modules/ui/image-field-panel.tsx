import type { ReactNode, Ref } from "react";

import { Stack, Text } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button } from "@analemma/ui/primitives/button";
import { NecessityBadge } from "@analemma/ui/primitives/form-fields";
import { Icon, MediaLabel } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";

import { useImageOverlay } from "./hooks/use-image-overlay";
import { ImageFieldNotice } from "./image-field-notice";

import { QueryContent } from "@/components/query-content";
import { type MessageKey, useTranslate } from "@/i18n/use-translate";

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

/** 画像の入力欄が描く状態。 */
export type ImageFieldState =
  | {
      /** 未選択の状態。 */
      readonly _tag: "Empty";
    }
  | {
      /** 読み込み中の状態。 */
      readonly _tag: "Loading";
    }
  | {
      /** 取得に失敗した状態。 */
      readonly _tag: "Failed";
      /** 再試行中か。 */
      readonly isRetrying: boolean;
      /** 取得をやり直す操作。 */
      readonly onRetry: () => void;
    }
  | {
      /** 画像が見つからなかった状態。 */
      readonly _tag: "Missing";
    }
  | {
      /** 配信用の画像が無い状態。 */
      readonly _tag: "Unavailable";
      /** 表示する画像の名前。 */
      readonly name: string | undefined;
      /** バッジに出す文言のキー。 */
      readonly badge: MessageKey | undefined;
      /** バッジの色の用途。 */
      readonly tone: "neutral" | "info" | "danger";
      /** 配信用の画像ができるのを待っているか。 */
      readonly isPending: boolean;
      /** 状態の案内文のキー。 */
      readonly message: MessageKey;
    }
  | {
      /** 配信用の画像を表示する状態。 */
      readonly _tag: "Preview";
      /** 表示する画像の名前。 */
      readonly name: string | undefined;
      /** 代替テキスト。 */
      readonly alt: string;
      /** 最小の配信用画像の URL。 */
      readonly src: string;
      /** 配信用画像の srcset。 */
      readonly srcSet: string;
      /** 最小の配信用画像の幅。 */
      readonly width: number;
      /** 最小の配信用画像の高さ。 */
      readonly height: number;
      /** バッジに出す文言のキー。 */
      readonly badge: MessageKey | undefined;
    };

type ImageFieldPanelProps = {
  /** 項目のラベル。 */
  label: string;
  /** 必須の項目か。 */
  required: boolean;
  /** 入力エラーの文言。 */
  error?: string | undefined;
  /** 入力エラーの ID。 */
  errorId: string;
  /** 画像の欄の表示状態。 */
  state: ImageFieldState;
  /** 操作の対象を表す項目の名前。 */
  target: string;
  /** 画像を選ぶボタンの参照。 */
  trigger?: Ref<HTMLButtonElement>;
  /** 再試行ボタンの参照。 */
  retryRef?: Ref<HTMLButtonElement>;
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
  state,
  target,
  trigger = null,
  retryRef = null,
  onChoose,
  onRemove,
}: ImageFieldPanelProps): ReactNode => {
  const t = useTranslate();
  const selected = state._tag !== "Empty";
  const isPreview = state._tag === "Preview";
  const mode = selected ? (isPreview ? "image" : "state") : "empty";

  const chooseLabel = t(
    selected ? "pageModuleEditor.replaceImage" : "pageModuleEditor.chooseImage",
  );

  const removeLabel = t("pageModuleEditor.removeImage");

  const actionName = (action: string) =>
    t("pageModuleEditor.imageAction", { action, target });

  const { frame, hover, leave, press, reveal, blur, open } = useImageOverlay();
  const style = preview({ mode, open: isPreview && open });
  const describedBy = error === undefined ? undefined : errorId;

  const chooseButton = isPreview ? (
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
      <Icon name={mode === "state" ? "arrow-left-right" : "image"} size="sm" />
      {chooseLabel}
    </Button>
  );

  const canRemove = selected && !required;

  const removeButton = isPreview ? (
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

  const chooseTitle = isPreview ? chooseLabel : undefined;
  const removeTitle = isPreview ? removeLabel : undefined;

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

  const displayName =
    state._tag === "Preview" || state._tag === "Unavailable"
      ? (state.name ?? t("imageDetail.untitled"))
      : undefined;

  const statusLabel =
    state._tag === "Preview" && state.badge !== undefined ? (
      <MediaLabel>{t(state.badge)}</MediaLabel>
    ) : state._tag === "Unavailable" && state.badge !== undefined ? (
      <Badge tone={state.tone}>{t(state.badge)}</Badge>
    ) : undefined;

  const caption = displayName !== undefined && (
    <div className={style.caption()}>
      <div className="line-clamp-2 min-w-0" title={displayName}>
        <Text variant="label">{displayName}</Text>
      </div>
      {statusLabel}
    </div>
  );

  let stateBody: ReactNode = null;

  switch (state._tag) {
    case "Loading":
    case "Failed": {
      const query =
        state._tag === "Loading"
          ? state
          : ({
              _tag: "Failed",
              isRetrying: state.isRetrying,
              retry: state.onRetry,
            } as const);

      stateBody = (
        <div className="w-full">
          <QueryContent
            query={query}
            level={3}
            loading="list"
            errorLayout="embedded"
            retryRef={retryRef}
            failedTitle={t("imageDetail.loadFailed")}
          >
            {() => null}
          </QueryContent>
        </div>
      );
      break;
    }
    case "Missing":
      stateBody = (
        <ImageFieldNotice message={t("pageModuleEditor.missingImage")} />
      );
      break;
    case "Unavailable":
      stateBody = (
        <ImageFieldNotice
          isPending={state.isPending}
          message={t(state.message)}
          caption={caption}
        />
      );
      break;
    case "Empty":
    case "Preview":
      break;
  }

  const previewImage = isPreview && (
    <img
      alt={state.alt}
      className={style.image()}
      decoding="async"
      height={state.height}
      sizes="(min-width: 48rem) 20rem, 100vw"
      src={state.src}
      srcSet={state.srcSet}
      width={state.width}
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
          onPointerEnter={isPreview ? hover : undefined}
          onPointerLeave={isPreview ? leave : undefined}
          onPointerDownCapture={isPreview ? press : undefined}
          onClickCapture={isPreview ? reveal : undefined}
          onBlur={isPreview ? blur : undefined}
        >
          {previewImage}
          {stateBody}
          <div className={style.overlay()}>
            {buttons}
            {isPreview && caption}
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
