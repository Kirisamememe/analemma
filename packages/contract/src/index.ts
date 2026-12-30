import type {
  InferContractRouterInputs,
  InferContractRouterOutputs,
} from "@orpc/contract";

import { articles } from "./articles/admin-articles";
import { publicArticles } from "./articles/public-articles";
import { enrollment } from "./auth/enrollment";
import { login } from "./auth/login";
import { passkeys } from "./auth/passkeys";
import { session } from "./auth/session";
import { dropbox } from "./dropbox/admin-dropbox";
import { health } from "./health";
import { images } from "./images/admin-images";
import { tagList } from "./images/admin-tag-list";
import { publicImages } from "./images/public-images";
import { kinds } from "./kinds/admin-kinds";
import { deployKinds } from "./kinds/deploy-kinds";
import { deployTokens } from "./kinds/deploy-tokens";
import { pageModules } from "./page-modules/admin-page-modules";
import { publicPageModules } from "./page-modules/public-page-modules";
import { publishedValues } from "./published-page/admin-published-values";
import { tags } from "./tags/admin-tags";

export {
  checkListedFields,
  type IncompleteArticleField,
  type ListedFieldsCheck,
  type ListedFieldsInput,
} from "./articles/check-listed-fields";
export {
  ARTICLE_OPENING_MAX_LENGTH,
  articleBody,
  articleContent,
  articleDatetime,
  articleId,
  type ArticleListStatus,
  articleListStatus,
  articleSlug,
  articleSummaryText,
  articleTitle,
  draftArticleDetail,
} from "./articles/article-values";
export {
  type PublishedArticleSummary,
  publishedArticleSummary,
} from "./articles/public-articles";
export {
  type PageModuleContent,
  pageModuleContent,
  pageModuleSlug,
  pageModuleTitle,
} from "./page-modules/page-module-values";
export {
  DROPBOX_IMPORT_MAX_PHOTOS,
  DROPBOX_REDIRECT_PATH,
  type DropboxImport,
} from "./dropbox/dropbox-values";
export { type ContentIssue, contentIssues } from "./kinds/content-issues";
export {
  booleanValue,
  dateValue,
  longTextValue,
  numberValue,
  REPEAT_MAX_ITEMS,
  textValue,
  urlValue,
} from "./kinds/content-values";
export { defaultImageTitle } from "./images/default-image-title";
export {
  IMAGE_BATCH_MAX,
  PHOTO_MAX_BYTES,
  type PublishedImageValue,
  publishedImageValue,
  imageAlt,
  imageDescription,
  imageId,
  imageTitle,
} from "./images/image-values";
export { MISSING_IMAGE } from "./images/missing-image";
export {
  type AdminTag,
  type TagFilter,
  type TagMaterial,
  type TagScope,
  type TagUsage,
  tagId,
  tagMaterial,
  tagName,
  tagSummary,
} from "./tags/tag-values";
export {
  imageListStatus,
  readImageCursor,
  writeImageCursor,
} from "./images/image-list";
export { deployTokenName } from "./kinds/deploy-tokens";
export {
  type FieldDefinition,
  type FieldDefinitionInput,
  fieldDefinitions,
} from "./kinds/field-definition";
export {
  type KindDefinition,
  type KindDefinitionInput,
  kindDefinition,
  kindDefinitionList,
} from "./kinds/kind-definition";
export {
  type AnyKind,
  type Kind,
  type KindContent,
  type KindOptions,
  defineKind,
} from "./define-kind/define-kind";
export {
  type BooleanOptions,
  type FieldOptions,
  type NestedOptions,
  type SelectOption,
  type SelectOptions,
  articleCollection,
  boolean,
  date,
  group,
  image,
  longText,
  number,
  optional,
  repeat,
  select,
  text,
  url,
} from "./define-kind/fields";
export {
  type ContentReferences,
  collectContentReferences,
} from "./published-page/content-references";
export {
  type ContentResolvers,
  type ResolvedContent,
  type ResolvedValue,
  resolveContent,
} from "./published-page/resolve-content";
export { articleList } from "./presets/article-list";
export { presetKinds } from "./presets/preset-kinds";
export {
  type ContentSchemaOptions,
  type UnknownKeys,
  toContentSchema,
} from "./kinds/to-content-schema";
export {
  authenticationCredential,
  passkeyName,
  registrationCredential,
} from "./auth/webauthn";

/** Analemma の API 全体の contract。 */
export const contract = {
  admin: {
    articles,
    deployTokens,
    dropbox,
    pageModules: { ...pageModules, publishedValues },
    images,
    kinds,
    passkeys,
    session,
    tags: { list: tagList, ...tags },
  },
  auth: { enrollment, login },
  deploy: { kinds: deployKinds },
  public: {
    articles: publicArticles,
    pageModules: publicPageModules,
    health,
    images: publicImages,
  },
};

/** contract の入力の型。 */
export type ContractInputs = InferContractRouterInputs<typeof contract>;

/** contract の出力の型。 */
export type ContractOutputs = InferContractRouterOutputs<typeof contract>;
