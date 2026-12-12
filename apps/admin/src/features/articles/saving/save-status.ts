/** 書きかけの保存先。 */
export type SavePlace = "server" | "browser";

/** 保存の進み具合。 */
export type SavePhase = "Idle" | "Saving" | "Saved" | "Failed";

/** 保存の状態。 */
export type SaveStatus = {
  /** 保存の進み具合。 */
  readonly phase: SavePhase;
  /** 保存先か、開いた記事がある場所。 */
  readonly place: SavePlace;
  /** 最後に保存できた日時か、開いた記事の最終更新日時(無ければ null)。 */
  readonly lastSavedAt: string | null;
};
