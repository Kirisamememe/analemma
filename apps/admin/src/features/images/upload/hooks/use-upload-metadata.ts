import { useCallback, useRef, useState } from "react";

import { defaultImageTitle } from "@analemma/contract";

import { createUploadValue } from "../upload-value";

import { useAppContext } from "@/api/app-context";
import { useIsApiMutationPending } from "@/api/server-state/pending-state";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import { isValidImageText } from "@/features/images/detail/logic/image-text";
import { mergeImageChange } from "@/features/images/detail/logic/merge-image-change";
import { DRAFT_TAG_KEY } from "@/features/images/tags/queries/change-image-tag";
import {
  isUploading,
  type ImageUpload,
} from "@/features/images/upload/logic/image-uploads";
import { uploadTagChanges } from "@/features/images/upload/logic/upload-tags";
import {
  saveUploadMetadata,
  type UploadMetadata,
  type UploadText,
} from "@/features/images/upload/queries/save-upload-metadata";
import { imageQueryKey, type LoadedImage } from "@/queries/image-query";
import { removeImageFromLists } from "@/queries/image-removal";
import {
  FILTERED_IMAGES_KEY,
  IMAGES_QUERY_KEY,
  updateImagePage,
} from "@/queries/images-query";
import { refreshImageTags } from "@/queries/tags-query";

const EMPTY: UploadMetadata = { title: "", description: "", tags: [] };
const FIELDS = ["title", "description"] as const;

type Entry = {
  /** 変更の有無を比べる基準の初期値。 */
  readonly initial: UploadMetadata;
  /** 管理者が入力した値。 */
  readonly values: UploadMetadata;
  /** 保存できた値。 */
  readonly saved: UploadMetadata;
  /** 保存の成否を次の送信で確かめるタグ。 */
  readonly retry: readonly string[];
};

type Save = {
  /** 送る一覧の中の番号。 */
  readonly id: number;
  /** server の画像 ID。 */
  readonly imageId: string;
  /** 変更した欄の値。 */
  readonly changes: Partial<UploadText>;
  /** 入力で変更したタグ。 */
  readonly tagChanges: ReadonlyMap<string, boolean>;
};

type SaveError = {
  /** 保存できない画像の番号。 */
  readonly id: number;
  /** 誤りがある欄か、送信の失敗。 */
  readonly reason: keyof UploadText | "failed" | "gone" | "tagGone";
};

type SaveCallbacks = {
  /** 画面を離れる前か。 */
  readonly isActive: () => boolean;
  /** すべての保存を終えた後の処理。 */
  readonly onComplete: () => void;
};

const changed = (entry: Entry, field: keyof UploadText): boolean =>
  entry.values[field].trim() !== entry.saved[field].trim();

const tagChangesOf = ({ values, saved, retry }: Entry) =>
  uploadTagChanges({ selected: values.tags, saved: saved.tags, retry });

/** 送る画像ごとに入力を保ち、完了時に追加できた画像の変更を保存する。 */
export const useUploadMetadata = (
  uploads: readonly ImageUpload[],
  { isActive, onComplete }: SaveCallbacks,
) => {
  const { api } = useAppContext();
  const cache = useApiCache();
  const { update, updatePages, refresh } = cache;
  const creatingTag = useIsApiMutationPending(DRAFT_TAG_KEY);

  const [entries] = useState(() =>
    createUploadValue<ReadonlyMap<number, Entry>>(new Map()),
  );

  const defaults = new Map(
    uploads.map((upload) => [
      upload.id,
      {
        title: defaultImageTitle(upload.file.name) ?? "",
        description: "",
        tags: [],
      } satisfies UploadMetadata,
    ]),
  );

  const initialOf = (id: number): UploadMetadata => defaults.get(id) ?? EMPTY;

  const [error, setError] = useState<SaveError>();
  const pending = useRef<Save[] | undefined>(undefined);

  const reset = useCallback(() => {
    entries.set(new Map());
    setError(undefined);
  }, [entries]);

  const forgetSaved = useCallback(
    (id: number) => {
      const current = entries.read();
      const entry = current.get(id);

      if (entry) {
        entries.set(
          new Map(current).set(id, {
            ...entry,
            saved: entry.initial,
            retry: [],
          }),
        );
      }
    },
    [entries],
  );

  const hasChanges = (id: number): boolean => {
    const entry = entries.read().get(id);
    return (
      entry !== undefined &&
      (FIELDS.some((field) => changed(entry, field)) ||
        tagChangesOf(entry).size > 0)
    );
  };

  const complete = () => {
    entries.set(new Map());
    setError(undefined);
    onComplete();
  };

  const fail = (id: number, reason: SaveError["reason"]) => {
    pending.current = undefined;

    if (isActive()) setError({ id, reason });
  };

  const rememberAttempt = (item: Save) => {
    const current = entries.read();
    const entry = current.get(item.id);

    if (entry && item.tagChanges.size > 0) {
      entries.set(
        new Map(current).set(item.id, {
          ...entry,
          retry: [...item.tagChanges.keys()],
        }),
      );
    }
  };

  const saving = useApiMutation({
    send: (item: Save) => saveUploadMetadata(api, { ...item, isActive }),
    onSuccess: async (result, item) => {
      if (item.tagChanges.size > 0) await refreshImageTags(cache);

      if (result._tag === "Stopped") return;

      if (result._tag === "TagGone") {
        rememberAttempt(item);
        fail(item.id, "tagGone");

        return;
      }

      const detail = imageQueryKey(item.imageId);

      if (result._tag === "NotFound") {
        fail(item.id, "gone");
        await Promise.all([
          refresh(detail),
          removeImageFromLists(cache, item.imageId),
        ]);

        return;
      }

      const apply = mergeImageChange(result.image, "text");

      if (Object.keys(item.changes).length > 0) {
        await Promise.all([
          update<LoadedImage>(detail, (current) =>
            current._tag === "Succeeded"
              ? { ...current, data: apply(current.data) }
              : current,
          ),
          updatePages(
            { prefix: IMAGES_QUERY_KEY },
            updateImagePage(item.imageId, apply),
          ),
          refresh(FILTERED_IMAGES_KEY, "active"),
        ]);
      }

      if (!isActive()) return;

      const current = entries.read();
      const entry = current.get(item.id);

      if (entry) {
        entries.set(
          new Map(current).set(item.id, {
            ...entry,
            saved: entry.values,
            retry: [],
          }),
        );
      }

      const next = pending.current?.shift();

      if (next === undefined) {
        pending.current = undefined;
        complete();
      } else saving.mutate(next);
    },
    onError: (item) => {
      rememberAttempt(item);

      if (item.tagChanges.size > 0) void refreshImageTags(cache);

      fail(item.id, "failed");
      void refresh(imageQueryKey(item.imageId), "active");
      void refresh(IMAGES_QUERY_KEY, "active");
    },
  });

  const finish = () => {
    if (pending.current !== undefined || creatingTag || isUploading(uploads)) {
      return;
    }

    const queue: Save[] = [];

    for (const { id, imageId, status } of uploads) {
      const entry = entries.read().get(id);

      const isRegistered = status === "added" || status === "converting";

      if (entry === undefined || !isRegistered || imageId === undefined) {
        continue;
      }

      const changes: Partial<UploadText> = {};

      for (const field of FIELDS) {
        if (!changed(entry, field)) continue;

        if (!isValidImageText(field, entry.values[field])) {
          setError({ id, reason: field });

          return;
        }

        changes[field] = entry.values[field];
      }

      const tagChanges = tagChangesOf(entry);

      if (Object.keys(changes).length > 0 || tagChanges.size > 0) {
        queue.push({ id, imageId, changes, tagChanges });
      }
    }

    const first = queue.shift();

    if (first === undefined) complete();
    else {
      setError(undefined);
      pending.current = queue;
      saving.mutate(first);
    }
  };

  const change = (id: number, values: Partial<UploadMetadata>) => {
    if (pending.current !== undefined) return;

    if (error?.id === id) setError(undefined);

    const current = entries.read();
    const initial = initialOf(id);

    const entry = current.get(id) ?? {
      initial,
      values: initial,
      saved: initial,
      retry: [],
    };

    entries.set(
      new Map(current).set(id, {
        ...entry,
        values: { ...entry.values, ...values },
      }),
    );
  };

  return {
    subscribe: entries.subscribe,
    draft: (id: number) => entries.read().get(id)?.values ?? initialOf(id),
    change,
    finish,
    forgetSaved,
    hasChanges,
    isDirty: () => uploads.some(({ id }) => hasChanges(id)),
    error,
    isSaving: saving.isPending || creatingTag,
    reset,
  };
};
