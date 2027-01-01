import { type ReactNode, useId } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";
import { Button } from "@analemma/ui/primitives/button";
import {
  ChangedBadge,
  Fieldset,
  Legend,
  NecessityBadge,
} from "@analemma/ui/primitives/form-fields";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import { Text } from "@analemma/ui/typography";

import { CollectionActionLabel } from "./collection-action-label";
import { CollectionArticles } from "./collection-articles";
import { CollectionCard } from "./collection-card";
import { CollectionFailureRow } from "./collection-failure-row";
import { CollectionPicker } from "./collection-picker";
import { CollectionRow } from "./collection-row";
import { CollectionSkeleton } from "./collection-skeleton";

import { DashedButton } from "@/components/actions/ui/dashed-button";
import type {
  ArticleCollectionState,
  CollectionChoice,
} from "@/features/page-modules/editor/logic/article-collection-state";
import { useTranslate } from "@/i18n/use-translate";

type Drawn = {
  /** 記事の一覧か、その代わりの知らせ。 */
  readonly body: ReactNode;
  /** 欄の下に添える文。 */
  readonly note: string;
};

type Named = Pick<
  Extract<ArticleCollectionState, Record<"name", string>>,
  "name" | "choices"
>;

type Props = {
  /** フィールドのラベル。 */
  label: string;
  /** 必須のフィールドか。 */
  required: boolean;
  /** 操作の対象を表すフィールドの名前。 */
  target: string;
  /** 値を変えたことを示す文言。 */
  changedLabel?: string | undefined;
  /** 入力エラーの文言。 */
  error: string | undefined;
  /** フィールドの操作を止めるか。 */
  isDisabled: boolean;
  /** 固定タグを管理する画面の行き先。 */
  manageTagsHref: string;
  /** 日時を短く書くための、今の日時。 */
  now: Date;
  /** 欄の表示状態。 */
  state: ArticleCollectionState;
  /** 選んであるタグの ID(未選択なら null)。 */
  value: string | null;
  /** 選んだタグの ID を受け取る関数(外したら null)。 */
  onChange: (value: string | null) => void;
};

/** 公開サイトに渡す記事の一覧を見せ、固定タグで選び替える入力欄。 */
export const ArticleCollectionPanel = ({
  label,
  required,
  target,
  changedLabel,
  error,
  isDisabled,
  manageTagsHref,
  now,
  state,
  value,
  onChange,
}: Props): ReactNode => {
  const t = useTranslate();
  const errorId = useId();
  const necessity = required ? "required" : "optional";

  const nameOf = (action: string) =>
    t("pageModuleEditor.collection.action", { action, target });

  const manageTags = (
    <Text as="span" className="shrink-0 pe-1" variant="label">
      <Link href={manageTagsHref}>{t("tagManager.manage")}</Link>
    </Text>
  );

  const description = t("pageModuleEditor.collection.description");
  const choose = t("pageModuleEditor.collection.choose");
  const remove = t("pageModuleEditor.collection.remove");

  const clear = !required && (
    <Button
      aria-label={nameOf(remove)}
      icon="x"
      isDisabled={isDisabled}
      size="sm"
      tone="quiet"
      onPress={() => {
        onChange(null);
      }}
    />
  );

  const replace = (choices: readonly CollectionChoice[], action: string) => (
    <CollectionPicker
      choices={choices}
      label={nameOf(action)}
      surface="end"
      trigger={
        <Button
          aria-label={nameOf(action)}
          className="shrink-0"
          isDisabled={isDisabled}
          size="sm"
        >
          <CollectionActionLabel icon="arrow-left-right" label={action} />
        </Button>
      }
      value={value}
      onPick={onChange}
    />
  );

  const heading = ({ name, choices }: Named, count?: number) => (
    <>
      <Icon name="newspaper" />
      <HStack as="span" className="grow" gap={2} wrap={false}>
        <Text as="span" truncate variant="label">
          {name}
        </Text>
        {count !== undefined && (
          <Badge tone="neutral" variant="soft">
            {t("articles.count", { count })}
          </Badge>
        )}
      </HStack>
      {replace(choices, t("pageModuleEditor.collection.replace"))}
      {clear}
    </>
  );

  const draw = (): Drawn => {
    switch (state._tag) {
      case "Loading":
        return { body: <CollectionSkeleton />, note: description };
      case "TagsFailed":
        return {
          body: (
            <CollectionFailureRow
              isRetrying={state.isRetrying}
              retry={state.retry}
              title={t("pageModuleEditor.collection.tagsFailed")}
            />
          ),
          note:
            value === null
              ? description
              : t("pageModuleEditor.collection.tagsFailedNote"),
        };
      case "NoPinnedTags":
        return {
          body: (
            <CollectionRow icon="tag">
              <Text as="span" className="grow">
                {t("pageModuleEditor.collection.noPinnedTags")}
              </Text>
              {manageTags}
            </CollectionRow>
          ),
          note: t("pageModuleEditor.collection.noPinnedTagsNote"),
        };
      case "Unchosen":
        return {
          body: (
            <CollectionPicker
              choices={state.choices}
              label={nameOf(choose)}
              surface="field"
              trigger={
                <DashedButton
                  aria-label={nameOf(choose)}
                  isDisabled={isDisabled}
                >
                  <Icon name="newspaper" />
                  {choose}
                </DashedButton>
              }
              value={value}
              onPick={onChange}
            />
          ),
          note: description,
        };
      case "Unpinned":
      case "Missing": {
        const isMissing = state._tag === "Missing";

        return {
          body: (
            <CollectionRow icon="pin-off" isDanger>
              <Text as="span" className="grow" truncate variant="label">
                {isMissing
                  ? t("pageModuleEditor.collection.missingName")
                  : state.name}
              </Text>
              {state.choices.length === 0
                ? manageTags
                : replace(
                    state.choices,
                    t("pageModuleEditor.collection.chooseAgain"),
                  )}
              {clear}
            </CollectionRow>
          ),
          note: isMissing
            ? t("pageModuleEditor.collection.missing")
            : t("pageModuleEditor.collection.unpinned", { name: state.name }),
        };
      }
      case "ArticlesFailed":
        return {
          body: (
            <CollectionCard heading={heading(state)}>
              <CollectionFailureRow
                isEmbedded
                isRetrying={state.isRetrying}
                retry={state.retry}
                title={t("articles.loadFailed")}
              />
            </CollectionCard>
          ),
          note: t("pageModuleEditor.collection.articlesFailedNote"),
        };
      case "Chosen": {
        const { name, articles } = state;
        const count = articles.length;

        return {
          body: (
            <CollectionCard heading={heading(state, count)}>
              <CollectionArticles articles={articles} now={now} />
            </CollectionCard>
          ),
          note:
            count === 0
              ? t("pageModuleEditor.collection.emptyNote", { name })
              : t("pageModuleEditor.collection.sends", { count }),
        };
      }
    }
  };

  const { body, note } = draw();
  const isStale = state._tag === "Unpinned" || state._tag === "Missing";

  return (
    <Fieldset
      aria-describedby={error === undefined ? undefined : errorId}
      isInvalid={error !== undefined}
    >
      <Legend className="pb-1.5">
        <HStack as="span" gap={2}>
          {label}
          <NecessityBadge isSpoken necessity={necessity}>
            {t(`ui.${necessity}`)}
          </NecessityBadge>
          {changedLabel !== undefined && (
            <ChangedBadge>{changedLabel}</ChangedBadge>
          )}
        </HStack>
      </Legend>
      <VStack gap={1.5}>
        {body}
        <Text tone={isStale ? "danger" : "muted"} variant="caption">
          {note}
        </Text>
        {error !== undefined && (
          <Text id={errorId} role="alert" tone="danger" variant="caption">
            {error}
          </Text>
        )}
      </VStack>
    </Fieldset>
  );
};
