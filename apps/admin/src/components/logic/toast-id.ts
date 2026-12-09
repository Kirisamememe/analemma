/** 対象ごとに分ける Toast ID の種別。 */
type ScopedToastScope =
  | "article-save-unpublished"
  | "article-publication"
  | "image-edit-load"
  | "image-edit-save"
  | "image-delete"
  | "image-publication"
  | "image-tag-editor"
  | "save-page-module"
  | "delete-page-module";

/** 操作単位で1つに決まる Toast ID の種別。 */
type FixedToastScope =
  | "issue-deploy-token"
  | "revoke-deploy-token"
  | "image-upload-retry"
  | "add-passkey"
  | "delete-passkey"
  | "rename-passkey"
  | "log-out"
  | "log-out-all"
  | "edit-tag"
  | "tag-pin"
  | "enroll"
  | "login";

/** Toast の識別子を種別と対象 ID から組み立てる。 */
export const toastId = (
  ...args:
    | readonly [scope: FixedToastScope]
    | readonly [scope: ScopedToastScope, targetId: string]
): string => (args.length === 2 ? `${args[0]}:${args[1]}` : args[0]);
