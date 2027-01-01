import { z } from "zod";

import { imageId } from "../images/image-values";

/** Dropbox の認可の画面から戻る、管理画面の path。 */
export const DROPBOX_REDIRECT_PATH = "/images/dropbox/callback";

/** 1回の取り込みで選べる写真の数の上限。 */
export const DROPBOX_IMPORT_MAX_PHOTOS = 4000;

/** Dropbox のファイルの ID。 */
export const dropboxFileId = z
  .string()
  .regex(/^id:[\w\-]{1,128}$/v)
  .describe(
    "Dropbox のファイルの ID(id: で始まる)。移しても名前を変えても変わらない。",
  );

/** Dropbox との接続の状態。 */
export const dropboxConnection = z.discriminatedUnion("status", [
  z.object({
    status: z
      .literal("unconfigured")
      .describe("server に Dropbox のアプリの app key と app secret が無い。"),
  }),
  z.object({
    status: z
      .literal("disconnected")
      .describe("どのアカウントにもつないでいない。"),
  }),
  z.object({
    status: z.literal("connected").describe("アカウントにつないでいる。"),
    accountName: z.string().describe("つないだアカウントの表示名。"),
    accountEmail: z.string().describe("つないだアカウントのメールアドレス。"),
    connectedAt: z.iso.datetime({ offset: true }).describe("つないだ日時。"),
  }),
]);

/** Dropbox の App folder にある、取り込める写真。 */
export const dropboxPhoto = z.object({
  id: dropboxFileId,
  path: z
    .string()
    .startsWith("/")
    .describe(
      "App folder の中のパス(大文字と小文字は、Dropbox での表示のとおり)。",
    ),
  size: z.int().nonnegative().describe("ファイルの大きさ(bytes)。"),
  modifiedAt: z.iso
    .datetime({ offset: true })
    .describe("Dropbox でファイルが最後に変わった日時。"),
  contentHash: z
    .string()
    .regex(/^[0-9a-f]{64}$/v)
    .describe(
      "Dropbox の content_hash(取り込むときに、選んだときの中身を伝える)。",
    ),
  imported: z
    .object({
      imageId: imageId
        .nullable()
        .describe("取り込んで作った画像の ID。画像を削除していれば null。"),
      importedAt: z.iso.datetime({ offset: true }).describe("取り込んだ日時。"),
    })
    .nullable()
    .describe("同じ中身の写真を取り込んだ記録。まだなら null。"),
});

/** 取り込む写真1枚の状態。 */
export const dropboxImportStatus = z
  .enum([
    "waiting",
    "importing",
    "added",
    "already-added",
    "not-found",
    "changed",
    "too-large",
    "unsupported",
    "failed",
  ])
  .describe(
    "waiting: 順番待ち。importing: 読み込みと変換の途中。added: 画像を作った。already-added: 同じ中身の写真を取り込み済み。not-found: 取り込みを始めた時点で、取り込める写真の一覧に無い(写真の拡張子でないファイルを含む)か、読み込むときに Dropbox に無かった。changed: 選んだ後に中身が変わった。too-large: 大きすぎる。unsupported: 形式に対応していない。failed: 想定外の失敗。",
  );

/** 1回の取り込みの進捗。 */
export const dropboxImport = z.object({
  startedAt: z.iso.datetime({ offset: true }).describe("始めた日時。"),
  finishedAt: z.iso
    .datetime({ offset: true })
    .nullable()
    .describe("すべての写真を終えた日時。まだなら null。"),
  photos: z
    .array(
      z.object({
        id: dropboxFileId,
        path: z
          .string()
          .describe(
            "始めたときの App folder の中のパス。そのときの一覧に無ければ空の文字列。",
          ),
        status: dropboxImportStatus,
        imageId: imageId
          .nullable()
          .describe(
            "作った画像か、同じ中身で取り込み済みの画像の ID。無ければ null。",
          ),
      }),
    )
    .describe("選んだ順の写真。"),
});

/** 1回の取り込みの進捗の値。 */
export type DropboxImport = z.output<typeof dropboxImport>;
