import type { UploadValue } from "../upload-value";

/** 送る画像1枚の状態。 */
export type UploadStatus =
  | "waiting"
  | "sending"
  | "converting"
  | "added"
  | "too-large"
  | "unsupported"
  | "unreadable"
  | "interrupted"
  | "replacing"
  | "failed";

/** 管理画面から送る画像1枚。 */
export type ImageUpload = {
  /** 一覧の中で画像を見分ける番号。 */
  readonly id: number;
  /** 選んだファイル。 */
  readonly file: File;
  /** 送る画像の状態。 */
  readonly status: UploadStatus;
  /** このファイルの送信済みの割合（%）。 */
  readonly progress?: UploadValue<number> | undefined;
  /** 追加できたときの、画像の ID。 */
  readonly imageId?: string | undefined;
  /** 元の画像を表示できないときに使う配信用の URL。 */
  readonly previewUrl?: string | undefined;
  /** 送れなかった後に、送り直したか。 */
  readonly retried?: boolean | undefined;
  /** server の受付が埋まっていて、待たされた回数。 */
  readonly deferrals?: number | undefined;
};

/** 送る画像の一覧に追加するファイルと、1枚の大きさの上限。 */
export type QueuedFiles = {
  /** 選んだファイル。 */
  readonly files: readonly File[];
  /** 1枚の大きさの上限(bytes)。 */
  readonly maxBytes: number;
};

/** 選んだファイルを、送る画像の一覧の後ろに追加する。 */
export const queueImages = (
  uploads: readonly ImageUpload[],
  { files, maxBytes }: QueuedFiles,
): readonly ImageUpload[] => {
  const firstId = (uploads.at(-1)?.id ?? 0) + 1;

  return [
    ...uploads,
    ...files.map((file, index) => ({
      id: firstId + index,
      file,
      status:
        file.size === 0
          ? ("unsupported" as const)
          : file.size > maxBytes
            ? ("too-large" as const)
            : ("waiting" as const),
    })),
  ];
};

const MAX_DEFERRALS = 12; // 待ち時間と合わせて約2分。server が1枚の変換を待つ時間と同じ

/** 送信中の画像と合わせて上限まで、待機中の画像を選んだ順に返す。 */
export const nextUploads = (
  uploads: readonly ImageUpload[],
  limit: number,
): readonly ImageUpload[] => {
  const available =
    limit - uploads.filter(({ status }) => status === "sending").length;

  return uploads
    .filter(({ status }) => status === "waiting")
    .slice(0, Math.max(0, available));
};

/** 画像の状態を変える。 */
export const withStatus =
  (id: number, status: UploadStatus) =>
  (uploads: readonly ImageUpload[]): readonly ImageUpload[] =>
    uploads.map((upload) =>
      upload.id === id ? { ...upload, status, progress: undefined } : upload,
    );

/** server の受付が埋まっていた画像の状態を変える。 */
export const deferUpload =
  (id: number) =>
  (uploads: readonly ImageUpload[]): readonly ImageUpload[] =>
    uploads.map((upload) => {
      if (upload.id !== id) return upload;

      const deferrals = (upload.deferrals ?? 0) + 1;

      return deferrals < MAX_DEFERRALS
        ? { ...upload, status: "waiting", progress: undefined, deferrals }
        : {
            ...upload,
            status: "failed",
            progress: undefined,
            deferrals: undefined,
          };
    });

/** 送れなかった画像を、送り直す画像として待たせる。 */
export const retryUpload =
  (id: number) =>
  (uploads: readonly ImageUpload[]): readonly ImageUpload[] =>
    uploads.map((upload) =>
      upload.id === id &&
      (upload.status === "failed" ||
        upload.status === "interrupted" ||
        upload.status === "replacing")
        ? {
            ...upload,
            status: "waiting",
            retried: true,
            deferrals: undefined,
            imageId: undefined,
          }
        : upload,
    );

/** 送るか送り直せる画像が残っているか。 */
export const hasUnsentImages = (uploads: readonly ImageUpload[]): boolean =>
  uploads.some(
    ({ status }) =>
      status === "waiting" ||
      status === "sending" ||
      status === "failed" ||
      status === "interrupted" ||
      status === "replacing",
  );

/** まだ送り終えていない画像があるか。 */
export const isUploading = (uploads: readonly ImageUpload[]): boolean =>
  uploads.some(
    ({ status }) =>
      status === "waiting" || status === "sending" || status === "replacing",
  );

/** 「完了」の前に確かめる、破棄する画像の枚数。 */
export const countDiscarded = (
  uploads: readonly ImageUpload[],
  hasChanges: (id: number) => boolean,
): number => {
  const discarded = uploads.filter(
    ({ status }) => status !== "added" && status !== "converting",
  );

  return discarded.some(
    ({ id, status }) =>
      status === "failed" || status === "interrupted" || hasChanges(id),
  )
    ? discarded.length
    : 0;
};

/** 送り終えた画像の結果を閉じる。 */
export const clearFinished = (
  uploads: readonly ImageUpload[],
): readonly ImageUpload[] =>
  uploads.filter(
    ({ status }) =>
      status === "waiting" || status === "sending" || status === "replacing",
  );
