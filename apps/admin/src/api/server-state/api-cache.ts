/** 1つの一覧のキーか、複数の一覧に共通のキー。 */
export type PageKey =
  | readonly unknown[]
  | Readonly<Record<"prefix", readonly unknown[]>>;

/** 一覧の1ページに変更を反映する関数。 */
export type PageUpdate<Page> = (page: Page, index: number) => Page;

/** server の取得済みデータに変更を反映する操作。 */
export type ApiCache = {
  /** 変更の前のデータを取り直し、表示していないものは `"active"` なら捨てるだけにする関数。 */
  readonly refresh: (
    key: readonly unknown[],
    refetchType?: "all" | "active",
  ) => Promise<void>;
  /** 取得を中断し、取り直さずにデータを差し替える関数。 */
  readonly replace: (key: readonly unknown[], data: unknown) => Promise<void>;
  /** 取得済みのデータに変更を反映する関数。 */
  readonly update: <Data>(
    key: readonly unknown[],
    apply: (data: Data) => Data,
  ) => Promise<void>;
  /** 取得済みの一覧のページを、server の書き換えの結果に合わせる関数。 */
  readonly updatePages: <Page>(
    key: PageKey,
    update: PageUpdate<Page>,
  ) => Promise<void>;
  /** 取得と送信のキャッシュを消す関数。 */
  readonly clear: () => void;
};
