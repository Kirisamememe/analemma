import type { ResolvedContent } from "@analemma/contract";

import type { JsonNode } from "../../../ui/editor/panel/json/logic/json-lines";
import type { EditorValues } from "../../logic/flat-content";

import type { ApiOutputs } from "@/api/api-types";

type PublicPage = ApiOutputs["public"]["pageModules"]["get"];

type Dates = "publishedAt" | "updatedAt";

/** 公開 API の応答の形で、まだ決まっていない日時を null にしたもの。 */
export type PublicResponse = Required<Omit<PublicPage, Dates | "content">> & {
  readonly [Key in Dates]: PublicPage[Key] | null;
} & {
  /** 画像と記事コレクションを置き換えた中身。 */
  readonly content: ResolvedContent<JsonNode>;
};

/** 入力中の値と、公開用の値に置き換えた中身。 */
type Input = {
  /** 種類の名前。 */
  readonly kind: string;
  /** 保存してあるページモジュールの日時(新しいものでは無し)。 */
  readonly page: Readonly<Record<Dates, string | null>> | undefined;
  /** フォームの今の値。 */
  readonly values: Pick<EditorValues, "slug" | "title">;
  /** 置き換えた中身。 */
  readonly content: ResolvedContent<JsonNode>;
};

/** 入力中の内容を、公開 API の応答の形にする。 */
export const toPublicResponse = ({
  kind,
  page,
  values,
  content,
}: Input): PublicResponse => ({
  kind,
  slug: values.slug,
  title: values.title.trim(),
  publishedAt: page?.publishedAt ?? null,
  updatedAt: page?.updatedAt ?? null,
  content,
});
