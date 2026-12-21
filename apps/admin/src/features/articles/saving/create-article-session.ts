import { type SaveTimer, createSaveScheduler } from "./create-save-scheduler";
import type { SavePlace, SaveStatus } from "./save-status";

import type { ArticleContent } from "@/features/articles/logic/article-content";
import type { ArticlePublication } from "@/features/articles/queries/publish-edited-article";
import type { DraftWrite } from "@/features/articles/queries/save-draft";
import type { ArticleUpdate } from "@/features/articles/queries/update-article";
import {
  type ValueStore,
  createValueStore,
} from "@/features/articles/value-store";
import type { LocalWrite } from "@/local-store/local-table";

/** ブラウザに残す書きかけが元にしたもの。 */
export type BackupBase = {
  /** 元にした、server の記事の最終更新日時。 */
  readonly updatedAt: string;
  /** このタブが最後に読み書きした書きかけを書いた日時。 */
  readonly seen: string | null;
};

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
  /** 開いたときに読んだ、ブラウザに残っていた書きかけを書いた日時(無いか読めなければ null)。 */
  readonly backupSavedAt?: string | null;
  /** 下書きを、元にした記事の最終更新日時と一緒に server に保存する関数。 */
  readonly saveDraft: (
    content: ArticleContent,
    basedOn: string,
  ) => Promise<DraftWrite>;
  /** 書きかけを、元にしたものと一緒にブラウザに残す関数。 */
  readonly saveBackup: (
    content: ArticleContent,
    base: BackupBase,
  ) => Promise<LocalWrite>;
  /** 公開中・非公開の記事を、元にした記事の最終更新日時と一緒に server に書く関数。 */
  readonly updateArticle: (
    content: ArticleContent,
    basedOn: string,
  ) => Promise<ArticleUpdate>;
  /** server に保存してある内容で、記事を公開する関数。 */
  readonly publishArticle: () => Promise<ArticlePublication>;
  /** このタブが最後に読み書きした書きかけを、ブラウザから消し、残っていないかを返す関数。 */
  readonly removeBackup: (seen: string | null) => Promise<boolean>;
  /** 記事が下書きでなくなったと分かったときに呼ぶ関数。 */
  readonly onLeftDraft: () => void;
  /** 保存先の方が、ほかのタブや端末で後から書き換えられていて、保存を断られたときに1回だけ呼ぶ関数。 */
  readonly onStale: () => void;
  /** server に保存していない下書きの変更があるときに呼ぶ関数。 */
  readonly onDraftChange?: () => void;
  /** まだ保存していない変更を残さずに、下書きを server に保存できたときに呼ぶ関数。 */
  readonly onDraftSaved?: () => void;
  /** 書きかけを読む相手を外し始めたときに、残りの保存が終わるまでの Promise を渡して呼ぶ関数。 */
  readonly onRelease?: (saving: Promise<void>) => void;
  /** 今の日時を返す関数。 */
  readonly now?: () => Date;
  /** 保存を待つタイマー。 */
  readonly timer?: SaveTimer;
};

/** 「更新」の結果。 */
export type UpdateOutcome = ArticleUpdate | Readonly<Record<"_tag", "Skipped">>;

/** 公開の結果。 */
export type PublishOutcome =
  | ArticlePublication
  | Exclude<UpdateOutcome, Readonly<Record<"_tag", "Saved">>>
  | Readonly<Record<"_tag", "NotSaved">>;

/** 保存の結果。 */
type WriteResult = "Saved" | "Stale" | "Failed";

/** 1つの記事の書きかけを保存する、編集の作業。 */
export type ArticleSession = {
  /** 保存の状態。 */
  readonly status: ValueStore<SaveStatus>;
  /** 公開中・非公開の記事に、server へまだ送っていない書きかけがあるか。 */
  readonly hasUnsent: ValueStore<boolean>;
  /** 今の書きかけを、公開中・非公開の記事に書き、終わるまで待つ。 */
  readonly update: () => Promise<UpdateOutcome>;
  /** 書きかけが変わったことを知らせる。 */
  readonly touch: () => void;
  /** 待っている保存をすぐに行い、終わるまで待つ。 */
  readonly flush: () => Promise<void>;
  /** 今の書きかけを server に書き終えてから記事を公開し、書けなければ公開しない。 */
  readonly publish: () => Promise<PublishOutcome>;
  /** 書きかけを読む相手をつなぎ、待っている保存を済ませて外す関数を返す。 */
  readonly connect: (source: ContentSource) => () => void;
};

const SKIPPED = { _tag: "Skipped" } as const;

/** 記事の公開状態で選んだ保存先に、書きかけを変更から5秒で保存し、保存先の方が新しければ保存をやめる作業を作る。 */
export const createArticleSession = ({
  place: initialPlace,
  updatedAt: openedAt,
  restoredAt = null,
  backupSavedAt = null,
  saveDraft,
  saveBackup,
  updateArticle,
  publishArticle,
  removeBackup,
  onLeftDraft,
  onStale,
  onDraftChange,
  onDraftSaved,
  onRelease,
  now = () => new Date(),
  timer,
}: Options): ArticleSession => {
  let place = initialPlace;
  let basedOn = openedAt; // 書きかけが元にした、server の記事の最終更新日時
  let seen = backupSavedAt; // このタブが最後に読み書きした、ブラウザの書きかけを書いた日時
  let isStale = false;
  let source: ContentSource | undefined;
  let edits = 0; // 書きかけが変わった回数
  let updating: Promise<UpdateOutcome> | undefined;
  let isSending = false;
  let skippedBackups = 0; // 送っている間に、ブラウザに残すのを飛ばした回数
  const unsent = createValueStore(restoredAt !== null);

  const status = createValueStore<SaveStatus>(
    restoredAt === null
      ? { phase: "Idle", place: "server", lastSavedAt: openedAt } // 開いた記事が server に保存された日時から出す
      : { phase: "Idle", place: "browser", lastSavedAt: restoredAt },
  );

  const backUp = async (content: ArticleContent): Promise<WriteResult> => {
    const backup = await saveBackup(content, { updatedAt: basedOn, seen });

    if (backup._tag === "Saved") seen = backup.savedAt;

    return backup._tag;
  };

  const write = async (content: ArticleContent): Promise<WriteResult> => {
    if (place === "browser") return backUp(content);

    const draft = await saveDraft(content, basedOn);

    if (draft._tag === "Saved") basedOn = draft.updatedAt;

    if (draft._tag !== "NotDraft") return draft._tag;

    place = "browser"; // 下書きでなくなった記事の書きかけは、ブラウザに残してから記事を取り直す

    const backedUp = await backUp(content);

    if (backedUp !== "Stale") onLeftDraft(); // 断られたら、開き直すときに記事も取り直す

    return backedUp;
  };

  const save = async (): Promise<void> => {
    if (source === undefined || isStale) return;

    if (isSending) {
      skippedBackups += 1; // 送っている間の書きかけは、送り終えてから残す

      return;
    }

    const { read, onSaved } = source;
    const content = read();
    const before = status.store.get();
    const written = edits;

    status.set({ phase: "Saving", place, lastSavedAt: before.lastSavedAt });

    const result = await write(content);

    if (result === "Stale") {
      isStale = true; // 開き直すまで、このタブの書きかけでは保存しない
      status.set(before);
      onStale();

      return;
    }

    if (result === "Saved") {
      status.set({ phase: "Saved", place, lastSavedAt: now().toISOString() });
      onSaved(content);

      if (place === "server" && edits === written) onDraftSaved?.();
    } else {
      status.set({
        phase: "Failed",
        place,
        lastSavedAt: place === before.place ? before.lastSavedAt : null, // 保存先が変わったら、前の保存先に保存できた日時を出さない
      });
    }
  };

  const scheduler = createSaveScheduler({ save, timer });

  const send = async (): Promise<UpdateOutcome> => {
    await scheduler.flush(); // 送れなかったときに失わないよう、先にブラウザに残す

    if (source === undefined || isStale) return SKIPPED;

    const { read, onSaved } = source;
    const content = read();
    const sent = edits;

    let isSaved = false;

    const skippedBefore = skippedBackups;

    isSending = true;

    try {
      const result = await updateArticle(content, basedOn);

      if (result._tag === "Stale") {
        isStale = true;
        onStale();
      }

      if (result._tag !== "Saved") return result;

      isSaved = true;
      basedOn = result.updatedAt;
      status.set({
        phase: "Saved",
        place: "server",
        lastSavedAt: now().toISOString(),
      });
      onSaved(content);

      if (edits === sent) {
        scheduler.cancel(); // 送った内容を、書きかけとして残し直さない
        unsent.set(false);

        if (await removeBackup(seen)) seen = null; // 消せずに残ったら、次の保存で上書きする
      }

      return result;
    } finally {
      isSending = false;

      const isBackupSkipped = skippedBackups !== skippedBefore && !isSaved;

      if (edits !== sent || isBackupSkipped) scheduler.touch(); // 送っている間に残せなかった分を残す
    }
  };

  const update = (): Promise<UpdateOutcome> => {
    if (updating !== undefined) return Promise.resolve(SKIPPED);

    const running = send().finally(() => {
      updating = undefined;
    });

    updating = running;

    return running;
  };

  const publish = async (): Promise<PublishOutcome> => {
    if (status.store.get().phase === "Failed") scheduler.touch(); // 保存に失敗したままの書きかけを、もう一度送る

    await scheduler.flush();

    if (isStale) return { _tag: "Stale" };

    if (place === "browser") {
      const updated = unsent.store.get() ? await update() : undefined;

      if (updated !== undefined && updated._tag !== "Saved") return updated;
    } else if (status.store.get().phase === "Failed") {
      return { _tag: "NotSaved" };
    }

    return publishArticle();
  };

  const release = async (connected: ContentSource): Promise<void> => {
    await updating?.catch(() => undefined); // 送っている間に打った分を残してから外す
    await scheduler.flush();

    if (source === connected) source = undefined;
  };

  return {
    status: status.store,
    hasUnsent: unsent.store,
    update,
    touch: () => {
      edits += 1;
      unsent.set(true);

      if (place === "server") onDraftChange?.();

      scheduler.touch();
    },
    flush: scheduler.flush,
    publish,
    connect: (next) => {
      source = next;

      return () => {
        const saving = release(next);

        onRelease?.(saving);
      };
    },
  };
};
