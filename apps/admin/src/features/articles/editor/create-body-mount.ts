import type {
  BodyEditor,
  OpenBodyEditor,
} from "@/features/articles/editor/logic/body-editor";
import {
  type TitleSync,
  createTitleSync,
} from "@/features/articles/editor/title-sync";
import {
  type ArticleFields,
  toArticleContent,
} from "@/features/articles/logic/article-content";
import type { ArticleSession } from "@/features/articles/saving/create-article-session";

/** 記事情報の欄を読み書きする相手。 */
export type FieldsSource = {
  /** 今の欄の値を読む。 */
  readonly read: () => ArticleFields;
  /** 本文の最初の H1 から、タイトルの欄を書き換える。 */
  readonly writeTitle: (title: string) => void;
};

/** 本文のエディタを付け外しする操作を作るときに渡すもの。 */
export type BodyMountOptions = {
  /** 最初の本文。 */
  readonly doc: string;
  /** 本文のエディタを開く関数。 */
  readonly open: OpenBodyEditor;
  /** 書きかけを保存する、編集の作業。 */
  readonly session: Pick<ArticleSession, "touch" | "connect">;
  /** 記事情報の欄。 */
  readonly fields: FieldsSource;
};

/** 記事情報の欄を置くまで、その代わりに、開いたときの値と本文の H1 から書いたタイトルを持つ。 */
export const holdFields = (initial: ArticleFields): FieldsSource => {
  let fields = initial;

  return {
    read: () => fields,
    writeTitle: (title) => {
      fields = { ...fields, title };
    },
  };
};

/** 値を読み、変わったことを受け取る入れ物。 */
export type ValueStore<T> = {
  /** 今の値。 */
  readonly get: () => T;
  /** 値が変わったときに呼ぶ関数を足し、外す関数を返す。 */
  readonly subscribe: (listener: () => void) => () => void;
};

/** 値の入れ物と、値を書き換えて知らせる関数。 */
type WritableValue<T> = {
  /** 読む側に渡す入れ物。 */
  readonly store: ValueStore<T>;
  /** 値を書き換え、変わったときだけ知らせる。 */
  readonly set: (next: T) => void;
};

const createValue = <T>(initial: T): WritableValue<T> => {
  let value = initial;
  const listeners = new Set<() => void>();

  return {
    store: {
      get: () => value,
      subscribe: (listener) => {
        listeners.add(listener);

        return () => {
          listeners.delete(listener);
        };
      },
    },
    set: (next) => {
      if (Object.is(next, value)) return;

      value = next;

      for (const listener of listeners) listener();
    },
  };
};

/** エディタの要素を置く場所に付ける ref の関数。 */
type Slot = (element: HTMLElement | null) => (() => void) | undefined;

/** 本文のエディタを画面に付け外しする操作。 */
export type BodyMount = {
  /** ソースエディタを置く場所に付ける。 */
  readonly source: Slot;
  /** WYSIWYG エディタを置く場所に付ける。 */
  readonly wysiwyg: Slot;
  /** タイトルの欄に入れた文字を、本文の最初の H1 に書く。 */
  readonly setTitle: (title: string) => void;
  /** 本文の長さ。 */
  readonly length: ValueStore<number>;
  /** ソースエディタの行を折り返しているか。 */
  readonly sourceWrapping: ValueStore<boolean>;
  /** ソースエディタの行を折り返すかを切り替え、開き直したときも保つ。 */
  readonly setSourceWrapping: (isWrapping: boolean) => void;
  /** 両方のエディタの下の端に重ねて、本文を覆う要素に付ける。 */
  readonly bottomCover: (element: HTMLElement | null) => void;
};

/** 開いている間のエディタと、つないだ作業を外す関数。 */
type Opened = {
  /** 本文のエディタ。 */
  readonly editor: BodyEditor;
  /** タイトルと最初の H1 の同期。 */
  readonly sync: TitleSync;
  /** 編集の作業から外す関数。 */
  readonly disconnect: () => void;
};

/** 置く場所に最初に付いたときにエディタを開き、両方から外れたら保存を済ませて片付ける。 */
export const createBodyMount = ({
  doc,
  open,
  session,
  fields,
}: BodyMountOptions): BodyMount => {
  let body = doc;
  let opened: Opened | undefined;
  let cover: HTMLElement | null = null;
  const length = createValue(doc.length);
  const wrapping = createValue(true); // エディタの既定は折り返す

  const text = (): string => opened?.editor.value() ?? body; // 片付けた後の保存は、最後の本文を送る

  const openEditor = (): Opened => {
    const editor = open({
      doc: body,
      onChange: () => {
        session.touch();
        opened?.sync.fromBody();

        if (opened !== undefined) length.set(opened.editor.length());
      },
      coveredBottom: () => cover,
    });

    editor.setSourceWrapping(wrapping.store.get());

    const sync = createTitleSync(editor, fields.writeTitle);

    const disconnect = session.connect({
      read: () => toArticleContent(fields.read(), text()),
      onSaved: (content) => {
        opened?.editor.markSaved(content.body);
      },
    });

    return { editor, sync, disconnect };
  };

  const close = (current: Opened): void => {
    body = current.editor.value();
    opened = undefined;
    current.disconnect();
    current.editor.destroy();
  };

  const slot =
    (key: "source" | "wysiwyg"): Slot =>
    (element) => {
      if (element === null) return undefined;

      opened ??= openEditor();
      const current = opened;
      const node = current.editor[key];
      element.append(node);

      return () => {
        node.remove();

        const { source, wysiwyg } = current.editor;

        if (opened === current && !source.isConnected && !wysiwyg.isConnected) {
          close(current);
        }
      };
    };

  return {
    source: slot("source"),
    wysiwyg: slot("wysiwyg"),
    setTitle: (title) => {
      opened?.sync.fromTitle(title);
    },
    length: length.store,
    sourceWrapping: wrapping.store,
    setSourceWrapping: (next) => {
      wrapping.set(next);
      opened?.editor.setSourceWrapping(next);
    },
    bottomCover: (element) => {
      cover = element;
    },
  };
};
