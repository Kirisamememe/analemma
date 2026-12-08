import type { SaveStatus } from "@/features/articles/saving/save-status";

/** 画面に出す、保存の状態。 */
export type SaveStatusLine =
  | {
      /** 保存の進み具合(添えるアイコンを決める)。 */
      readonly state: "Saving";
      /** 読み上げる文の訳のキー。 */
      readonly label: "articles.editor.saving";
      /** 出したままにする、前に保存できた日時(まだ無ければ null)。 */
      readonly savedAt: string | null;
    }
  | {
      /** 保存の進み具合と保存先(添えるアイコンを決める)。 */
      readonly state: "SavedOnServer" | "SavedInBrowser";
      /** 読み上げる文の訳のキー。 */
      readonly label: "articles.editor.savedAt" | "articles.editor.backedUpAt";
      /** 保存できた日時。 */
      readonly savedAt: string;
    }
  | {
      /** 保存の進み具合(添えるアイコンを決める)。 */
      readonly state: "Failed";
      /** 読み上げる文の訳のキー。 */
      readonly label:
        | "articles.editor.saveFailed"
        | "articles.editor.backupFailed";
      /** 画面に出す短い文の訳のキー。 */
      readonly message:
        | "articles.editor.notSaved"
        | "articles.editor.notBackedUp";
    };

/** 保存の状態から、画面に出すものを決める(出す日時が無ければ null)。 */
export const toSaveStatusLine = ({
  phase,
  place,
  lastSavedAt,
}: SaveStatus): SaveStatusLine | null => {
  const onServer = place === "server";

  if (phase === "Failed") {
    return onServer
      ? {
          state: "Failed",
          label: "articles.editor.saveFailed",
          message: "articles.editor.notSaved",
        }
      : {
          state: "Failed",
          label: "articles.editor.backupFailed",
          message: "articles.editor.notBackedUp",
        };
  }

  if (phase === "Saving") {
    return {
      state: "Saving",
      label: "articles.editor.saving",
      savedAt: lastSavedAt,
    };
  }

  if (lastSavedAt === null) return null;

  return onServer
    ? {
        state: "SavedOnServer",
        label: "articles.editor.savedAt",
        savedAt: lastSavedAt,
      }
    : {
        state: "SavedInBrowser",
        label: "articles.editor.backedUpAt",
        savedAt: lastSavedAt,
      };
};
