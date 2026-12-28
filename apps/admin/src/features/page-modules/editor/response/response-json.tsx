import type { ReactNode } from "react";

import { collectContentReferences, resolveContent } from "@analemma/contract";

import {
  loadPublishedValues,
  publishedValuesQueryKey,
} from "../../queries/published-values-query";
import { JsonView } from "../../ui/editor/panel/json/json-view";
import {
  type EditorBase,
  type EditorValues,
  toPageModuleContent,
} from "../logic/flat-content";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { toJsonLines } from "./logic/json-lines";
import { toResponseValues } from "./logic/response-values";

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

/** 入力中の内容で、公開サイトが受け取る JSON。 */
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

  const lines = toJsonLines({
    kind: kind.name,
    slug: values.slug,
    title: values.title.trim(),
    publishedAt: page?.publishedAt ?? null,
    updatedAt: page?.updatedAt ?? null,
    content: resolveContent({
      fields,
      content,
      resolvers: toResponseValues(loaded, {
        loading: t("ui.loading"),
        failed: t("pageModuleEditor.responseFailed"),
        rest: (count) => t("pageModuleEditor.responseRest", { count }),
      }),
    }),
  });

  return <JsonView lines={lines} />;
};
