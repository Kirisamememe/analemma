import { useRef, useState } from "react";

import { countDiscarded, isUploading } from "../logic/image-uploads";
import { useImageDrop } from "./use-image-drop";
import { useImageUploads } from "./use-image-uploads";

const ERROR_MESSAGES = {
  title: "imageDetail.invalidTitle",
  description: "imageDetail.invalidDescription",
  failed: "imageDetail.saveFailed",
  gone: "imageDetail.gone",
  tagGone: "imageTagEditor.gone",
} as const;

/** 画像を追加する Dialog の開閉、選択中の画像、送信・保存の表示をまとめる。 */
export const useUploadDialog = () => {
  const [isOpen, setOpen] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [selectedId, select] = useState<number>();

  const { uploads, add, retry, closeFailure, leaving, metadata, settle } =
    useImageUploads({
      onComplete: () => {
        setOpen(false);
        select(undefined);
      },
    });

  const open = (): void => {
    if (isOpen) return;

    addButton.current?.focus({ preventScroll: true });
    setOpen(true);
  };

  const receive = (files: readonly File[]): void => {
    if (files.length === 0 || metadata.isSaving) return;

    open();
    add(files);
  };

  const findDropTarget = (): HTMLElement | null => {
    if (metadata.isSaving) return null;

    return isOpen
      ? (panel.current?.closest<HTMLElement>("[role=dialog]") ?? null)
      : (addButton.current?.closest("main") ?? null);
  };

  const dragged = useImageDrop(findDropTarget, receive);

  const [discarded, setDiscarded] = useState(0);
  const [isDiscarding, setDiscarding] = useState(false);

  const finish = (): void => {
    const count = countDiscarded(uploads, metadata.hasChanges);

    if (count === 0) metadata.finish();
    else {
      setDiscarded(count);
      setDiscarding(true);
    }
  };

  const selected = uploads.find(({ id }) => id === selectedId) ?? uploads[0];
  const { error } = metadata;
  const problem = error && uploads.find(({ id }) => id === error.id);

  return {
    isOpen,
    open,
    setOpen: (next: boolean): void => {
      if (!next) closeFailure();

      setOpen(next);
    },
    receive,
    addButton,
    panel,
    retry,
    leaving,
    finish,
    discarding: {
      _tag: isDiscarding ? "Asking" : "Idle",
      count: Math.max(discarded, countDiscarded(uploads, metadata.hasChanges)),
      stay: () => {
        setDiscarding(false);
      },
      leave: () => {
        setDiscarding(false);
        metadata.finish();
      },
    } as const,
    metadata,
    dragged: metadata.isSaving ? null : dragged,
    select,
    selected,
    settle,
    uploads,
    isUploading: isUploading(uploads),
    problem: error &&
      problem && {
        name: problem.file.name,
        message: ERROR_MESSAGES[error.reason],
        show:
          selected?.id === problem.id
            ? undefined
            : () => {
                select(problem.id);
              },
      },
  };
};
