import { type SaveTimer, createSaveScheduler } from "./create-save-scheduler";
import {
  type SavePlace,
  type SaveStatusStore,
  createSaveStatusStore,
} from "./save-status";

import type { ArticleContent } from "@/features/articles/logic/article-content";
import type { DraftWrite } from "@/features/articles/queries/save-draft";
import type { LocalWrite } from "@/local-store/local-table";

/** 書きかけを読み、保存できたことを受け取る、編集の画面の側。 */
export type ContentSource = {
  /** 今の書きかけを読む。 */
  readonly read: () => ArticleContent;
  /** 保存できた書きかけを受け取る。 */
  readonly onSaved: (content: ArticleContent) => void;
};

type Options = {
  /** 最初の保存先。 */
  readonly place: SavePlace;
  /** 開いたときの、記事の最終更新日時。 */
  readonly updatedAt: string;
  /** 再開した書きかけを、ブラウザに残した日時。 */
  readonly restoredAt?: string | null;
  /** 下書きを server に保存する関数。 */
  readonly saveDraft: (content: ArticleContent) => Promise<DraftWrite>;
  /** 書きかけを、元にした記事の最終更新日時と一緒にブラウザに残す関数。 */
  readonly saveBackup: (
    content: ArticleContent,
    updatedAt: string,
  ) => Promise<LocalWrite>;
  /** 記事が下書きでなくなったと分かったときに呼ぶ関数。 */
  readonly onLeftDraft: () => void;
  /** 今の日時を返す関数。 */
  readonly now?: () => Date;
  /** 保存を待つタイマー。 */
  readonly timer?: SaveTimer;
};

/** 1つの記事の書きかけを保存する、編集の作業。 */
export type ArticleSession = {
  /** 保存の状態。 */
  readonly status: SaveStatusStore;
  /** 書きかけが変わったことを知らせる。 */
  readonly touch: () => void;
  /** 待っている保存をすぐに行い、終わるまで待つ。 */
  readonly flush: () => Promise<void>;
  /** 書きかけを読む相手をつなぎ、待っている保存を済ませて外す関数を返す。 */
  readonly connect: (source: ContentSource) => () => void;
};

/** 記事の公開状態で選んだ保存先に、書きかけを変更から5秒で保存する作業を作る。 */
export const createArticleSession = ({
  place: initialPlace,
  updatedAt: openedAt,
  restoredAt = null,
  saveDraft,
  saveBackup,
  onLeftDraft,
  now = () => new Date(),
  timer,
}: Options): ArticleSession => {
  let place = initialPlace;
  let basedOn = openedAt; // ブラウザに残す書きかけが元にした、server の記事の最終更新日時
  let source: ContentSource | undefined;

  const status = createSaveStatusStore(
    restoredAt === null
      ? { phase: "Idle", place: "server", lastSavedAt: openedAt } // 開いた記事が server に保存された日時から出す
      : { phase: "Idle", place: "browser", lastSavedAt: restoredAt },
  );

  const backUp = async (content: ArticleContent): Promise<boolean> =>
    (await saveBackup(content, basedOn))._tag === "Saved";

  const write = async (content: ArticleContent): Promise<boolean> => {
    if (place === "browser") return backUp(content);

    const draft = await saveDraft(content);

    if (draft._tag === "Saved") basedOn = draft.updatedAt;

    if (draft._tag !== "NotDraft") return draft._tag === "Saved";

    place = "browser"; // 下書きでなくなった記事の書きかけは、ブラウザに残してから記事を取り直す

    const backedUp = await backUp(content);
    onLeftDraft();

    return backedUp;
  };

  const save = async (): Promise<void> => {
    if (source === undefined) return;

    const { read, onSaved } = source;
    const content = read();
    const before = status.get();

    status.set({ phase: "Saving", place, lastSavedAt: before.lastSavedAt });

    if (await write(content)) {
      status.set({ phase: "Saved", place, lastSavedAt: now().toISOString() });
      onSaved(content);
    } else {
      status.set({
        phase: "Failed",
        place,
        lastSavedAt: place === before.place ? before.lastSavedAt : null, // 保存先が変わったら、前の保存先に保存できた日時を出さない
      });
    }
  };

  const scheduler = createSaveScheduler({ save, timer });

  const release = async (connected: ContentSource): Promise<void> => {
    await scheduler.flush();

    if (source === connected) source = undefined;
  };

  return {
    status,
    touch: scheduler.touch,
    flush: scheduler.flush,
    connect: (next) => {
      source = next;

      return () => {
        void release(next);
      };
    },
  };
};
