import type { ReactNode, Ref } from "react";

import { Cluster, Stack, Text } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { NecessityBadge } from "@analemma/ui/primitives/form-fields";

import { ImageFieldNotice } from "./image-field-notice";
import { EmptyImageField } from "./image-field/empty-image-field";
import type { ImageFieldActions } from "./image-field/image-field-actions";
import { ImageFieldPreview } from "./image-field/image-field-preview";
import { ImageFieldStatus } from "./image-field/image-field-status";

import { QueryContent } from "@/components/query-content";
import { type MessageKey, useTranslate } from "@/i18n/use-translate";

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

type Props = {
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
}: Props): ReactNode => {
  const t = useTranslate();
  const selected = state._tag !== "Empty";

  const chooseLabel = t(
    selected ? "pageModuleEditor.replaceImage" : "pageModuleEditor.chooseImage",
  );

  const removeLabel = t("pageModuleEditor.removeImage");

  const actionName = (action: string) =>
    t("pageModuleEditor.imageAction", { action, target });

  const actions: ImageFieldActions = {
    chooseLabel,
    chooseName: actionName(chooseLabel),
    removeLabel,
    removeName: actionName(removeLabel),
    canRemove: selected && !required,
    describedBy: error === undefined ? undefined : errorId,
    trigger,
    onChoose,
    onRemove,
  };

  const untitled = t("imageDetail.untitled");
  let field: ReactNode;

  switch (state._tag) {
    case "Empty":
      field = <EmptyImageField actions={actions} />;
      break;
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

      field = (
        <ImageFieldStatus actions={actions}>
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
        </ImageFieldStatus>
      );
      break;
    }
    case "Missing":
      field = (
        <ImageFieldStatus actions={actions}>
          <ImageFieldNotice message={t("pageModuleEditor.missingImage")} />
        </ImageFieldStatus>
      );
      break;
    case "Unavailable": {
      const name = state.name ?? untitled;

      field = (
        <ImageFieldStatus actions={actions}>
          <ImageFieldNotice
            isPending={state.isPending}
            message={t(state.message)}
            caption={
              <Cluster
                className="max-w-full min-w-0"
                gapX={2}
                gapY={1}
                justify="center"
              >
                <Text
                  className="line-clamp-2 min-w-0"
                  title={name}
                  variant="label"
                >
                  {name}
                </Text>
                {state.badge !== undefined && (
                  <Badge tone={state.tone}>{t(state.badge)}</Badge>
                )}
              </Cluster>
            }
          />
        </ImageFieldStatus>
      );
      break;
    }
    case "Preview":
      field = (
        <ImageFieldPreview
          actions={actions}
          alt={state.alt}
          badge={state.badge === undefined ? undefined : t(state.badge)}
          height={state.height}
          name={state.name ?? untitled}
          src={state.src}
          srcSet={state.srcSet}
          width={state.width}
        />
      );
      break;
  }

  const necessity = required ? "required" : "optional";

  return (
    <fieldset
      className="min-w-0"
      data-invalid={error === undefined ? undefined : true}
      aria-describedby={actions.describedBy}
    >
      <legend className="max-w-full pb-1.5">
        <Cluster as="span" gap={2}>
          <Text as="span" variant="label">
            {label}
          </Text>
          <NecessityBadge isSpoken necessity={necessity}>
            {t(`ui.${necessity}`)}
          </NecessityBadge>
        </Cluster>
      </legend>
      <Stack gap={1.5}>
        {field}
        {error !== undefined && (
          <Text id={errorId} role="alert" tone="danger" variant="caption">
            {error}
          </Text>
        )}
      </Stack>
    </fieldset>
  );
};
