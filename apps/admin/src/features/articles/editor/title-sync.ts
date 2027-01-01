/** 本文の最初の H1 を読み書きする操作。 */
export type HeadingSource = {
  /** 本文の最初の H1 をプレーンテキストで返す(無ければ null)。 */
  readonly firstHeading: () => string | null;
  /** 本文の最初の H1 を書き換える(無ければ先頭に足す)。 */
  readonly setFirstHeading: (title: string) => void;
};

/** タイトルの欄と本文の最初の H1 をそろえる操作。 */
export type TitleSync = {
  /** タイトルの欄に入れた文字を、本文の最初の H1 に書く。 */
  readonly fromTitle: (title: string) => void;
  /** 本文が変わったことを受け取る。 */
  readonly fromBody: () => void;
};

/** タイトルの欄と本文の最初の H1 を、互いに書き戻さずにそろえる操作を作る。 */
export const createTitleSync = (
  heading: HeadingSource,
  writeTitle: (title: string) => void,
): TitleSync => {
  let last = heading.firstHeading();
  let isSyncing = false; // 片方からもう片方へ写している間は、写した先から届く変更を受け取らない

  const sync = (write: () => void): void => {
    isSyncing = true;

    try {
      write();
    } finally {
      isSyncing = false;
    }
  };

  return {
    fromTitle: (title) => {
      if (isSyncing) return; // 本文の H1 から写した欄の変更を、本文に書き戻さない

      sync(() => {
        heading.setFirstHeading(title);
      });

      last = heading.firstHeading();
    },
    fromBody: () => {
      if (isSyncing) return; // 欄から書いた H1 で、打っている途中の欄を書き換えない

      const next = heading.firstHeading();

      if (next === last) return;

      last = next;

      if (next === null) return; // H1 を消しても、タイトルは残す

      sync(() => {
        writeTitle(next);
      });
    },
  };
};
