import type { ReactNode } from "react";

import {
  collectContentReferences,
  type ContentResolvers,
  resolveContent,
} from "@analemma/contract";

import {
  loadPublishedValues,
  publishedValuesQueryKey,
} from "../../queries/published-values-query";
import { JsonView } from "../../ui/editor/panel/json/json-view";
import {
  type JsonNode,
  toJsonLines,
} from "../../ui/editor/panel/json/logic/json-lines";
import { PanelCard } from "../../ui/editor/panel/panel-card";
import {
  type EditorBase,
  type EditorValues,
  toPageModuleContent,
} from "../logic/flat-content";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { CopyResponse } from "./copy-response";
import { toPublicResponse } from "./logic/public-response";
import { toCopiedValues, toShownValues } from "./logic/response-values";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { useTranslate } from "@/i18n/use-translate";

/** レスポンスの JSON に渡す値。 */
type Props = Pick<PageModuleEditorProps, "kind" | "page"> & {
  /** フォームを作ったときに決まる値。 */
  base: EditorBase;
  /** フォームの今の値。 */
  values: EditorValues;
};

/** 入力中の内容で、公開サイトが受け取る JSON のカード。 */
export const ResponseJson = ({
  kind,
  page,
  base,
  values,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const { fields } = base;
  const content = toPageModuleContent(base, values);
  const references = collectContentReferences(fields, content);
  const { imageIds, collectionTagIds } = references;

  const loaded = useApiQuery({
    key: publishedValuesQueryKey(references),
    load:
      imageIds.length + collectionTagIds.length === 0
        ? undefined
        : () => loadPublishedValues(api, references),
    keepsPreviousData: true,
  });

  const respondWith = (resolvers: ContentResolvers<JsonNode>) =>
    toPublicResponse({
      kind: kind.name,
      page,
      values,
      content: resolveContent({ fields, content, resolvers }),
    });

  const shown = respondWith(
    toShownValues(loaded, {
      loading: t("ui.loading"),
      failed: t("pageModuleEditor.responseFailed"),
      rest: (count) => t("pageModuleEditor.responseRest", { count }),
    }),
  );

  const copied = toCopiedValues(loaded, references);

  return (
    <PanelCard
      action={
        <CopyResponse
          write={
            copied === undefined
              ? undefined
              : () => JSON.stringify(respondWith(copied), null, 2)
          }
        />
      }
      title={t("pageModuleEditor.response")}
    >
      <JsonView lines={toJsonLines(shown)} />
    </PanelCard>
  );
};
