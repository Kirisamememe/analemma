/** Dropbox の認可の画面の URL を渡し、管理者が戻るのを待っている認可。 */
export type PendingAuthorization = {
  /** 認可の画面に渡した state。 */
  readonly state: string;
  /** 認可の画面に渡した redirect URI。 */
  readonly redirectUri: string;
  /** 認可を始めたセッションの ID。 */
  readonly sessionId: string;
};

/** 保存した認可と、切れる日時。 */
type Entry = PendingAuthorization & {
  /** 切れる日時のミリ秒。 */
  readonly expiresAt: number;
};

/** 待っている認可と照合する、戻ってきたリクエストの値。 */
export type AuthorizationReturn = {
  /** 戻ってきた state。 */
  readonly state: string;
  /** 戻ってきたリクエストのセッションの ID。 */
  readonly sessionId: string;
  /** 戻ってきた日時。 */
  readonly now: Date;
};

/** 戻るのを待っている認可を、state ごとに1回だけ取り出せる形で保持する store。 */
export type DropboxAuthorizations = {
  /** 認可を、state をキーにして保存する。 */
  readonly remember: (pending: PendingAuthorization, now: Date) => void;
  /** 戻ってきた state の、待っている認可を取り出し、store から削除する。 */
  readonly take: (
    returned: AuthorizationReturn,
  ) => PendingAuthorization | undefined;
};

/** 認可の画面を開いてから戻るまでを待つ時間。 */
export const AUTHORIZATION_LIFETIME_MS = 10 * 60 * 1000;

const CAPACITY = 20; // 同時に戻りを待つ認可は少ないので、これで足りる

/** 戻るのを待っている認可を、プロセスのメモリに保持する store を作る。 */
export const createDropboxAuthorizations = (): DropboxAuthorizations => {
  const entries = new Map<string, Entry>();

  return {
    remember: (pending, now) => {
      for (const oldest of entries.keys()) {
        if (entries.size < CAPACITY) break;

        entries.delete(oldest);
      }

      entries.set(pending.state, {
        ...pending,
        expiresAt: now.getTime() + AUTHORIZATION_LIFETIME_MS,
      });
    },
    take: ({ state, sessionId, now }) => {
      const entry = entries.get(state);

      entries.delete(state);

      if (
        entry === undefined ||
        entry.expiresAt <= now.getTime() ||
        entry.sessionId !== sessionId
      ) {
        return undefined;
      }

      return { state, redirectUri: entry.redirectUri, sessionId };
    },
  };
};
