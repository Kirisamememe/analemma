import type {
  BodyImageStates,
  StoredImage,
} from "@/features/articles/body-images/logic/body-image";
import {
  type BodyImagesOptions,
  createBodyImages,
} from "@/features/articles/editor/create-body-images";
import type {
  BodyEditor,
  BodyEditorOptions,
  FormatCommands,
} from "@/features/articles/editor/logic/body-editor";
import {
  type TitleSync,
  createTitleSync,
} from "@/features/articles/editor/title-sync";
import {
  type ArticleContent,
  type ArticleFields,
  toArticleContent,
} from "@/features/articles/logic/article-content";
import type { ArticleSession } from "@/features/articles/saving/create-article-session";
import {
  type ValueStore,
  createValueStore,
} from "@/features/articles/value-store";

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
  readonly open: (options: BodyEditorOptions) => BodyEditor;
  /** 書きかけを保存する、編集の作業。 */
  readonly session: Pick<ArticleSession, "touch" | "connect">;
  /** 記事情報の欄。 */
  readonly fields: FieldsSource;
  /** 本文が使う画像を、ID で読む関数。 */
  readonly loadImages: BodyImagesOptions["load"];
  /** 画像を出せない間に、代わりに描く絵。 */
  readonly imageStates: BodyImageStates;
};

/** エディタの要素を置く場所に付ける ref の関数。 */
type Slot = (element: HTMLElement | null) => (() => void) | undefined;

/** 本文のエディタを画面に付け外しする操作。 */
export type BodyMount = {
  /** ソースエディタを置く場所に付ける。 */
  readonly source: Slot;
  /** WYSIWYG エディタを置く場所に付ける。 */
  readonly wysiwyg: Slot;
  /** 今の記事情報の欄と本文から、送る内容を読む。 */
  readonly read: () => ArticleContent;
  /** タイトルの欄に入れた文字を、本文の最初の H1 に書く。 */
  readonly setTitle: (title: string) => void;
  /** 本文の長さ。 */
  readonly length: ValueStore<number>;
  /** ソースエディタの行を折り返しているか。 */
  readonly sourceWrapping: ValueStore<boolean>;
  /** ソースエディタの行を折り返すかを切り替え、開き直したときも保つ。 */
  readonly setSourceWrapping: (isWrapping: boolean) => void;
  /** 本文の変更を取り消せるか。 */
  readonly canUndo: ValueStore<boolean>;
  /** 取り消した変更をやり直せるか。 */
  readonly canRedo: ValueStore<boolean>;
  /** 開いているエディタで、本文の書式を変える。 */
  readonly format: (change: (editor: FormatCommands) => void) => void;
  /** 開いているエディタの本文に、選んだ画像をキャプションを添えて差し込む。 */
  readonly insertImage: (image: StoredImage, caption: string) => void;
  /** 開いているエディタに、選択を変えずにフォーカスを移す。 */
  readonly focus: () => void;
  /** 開いているエディタで選んでいる文字を返す。 */
  readonly selectedText: () => string;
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
  loadImages,
  imageStates,
}: BodyMountOptions): BodyMount => {
  let body = doc;
  let opened: Opened | undefined;
  let cover: HTMLElement | null = null;
  const length = createValueStore(doc.length);
  const wrapping = createValueStore(true); // エディタの既定は折り返す
  const undoable = createValueStore(false);
  const redoable = createValueStore(false);

  const images = createBodyImages({
    load: loadImages,
    states: imageStates,
    onChange: (next) => {
      opened?.editor.setImages(next);
    },
  });

  const readHistory = (editor: BodyEditor): void => {
    undoable.set(editor.canUndo());
    redoable.set(editor.canRedo());
  };

  const text = (): string => opened?.editor.value() ?? body; // 片付けた後の保存は、最後の本文を送る

  const read = (): ArticleContent => toArticleContent(fields.read(), text());

  const openEditor = (): Opened => {
    const editor = open({
      doc: body,
      onChange: () => {
        session.touch();

        if (opened === undefined) return;

        opened.sync.fromBody();
        length.set(opened.editor.length());
        readHistory(opened.editor);
      },
      coveredBottom: () => cover,
      images: images.current(),
      loadingImage: imageStates.loading,
      onMissingImage: images.request,
    });

    editor.setSourceWrapping(wrapping.store.get());
    readHistory(editor);

    const sync = createTitleSync(editor, fields.writeTitle);

    const disconnect = session.connect({
      read,
      onSaved: (content) => {
        opened?.editor.markSaved(content.body);
      },
    });

    images.watch();

    return { editor, sync, disconnect };
  };

  const close = (current: Opened): void => {
    body = current.editor.value();
    opened = undefined;
    undoable.set(false);
    redoable.set(false);
    images.unwatch();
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
    read,
    setTitle: (title) => {
      opened?.sync.fromTitle(title);
    },
    length: length.store,
    sourceWrapping: wrapping.store,
    setSourceWrapping: (next) => {
      wrapping.set(next);
      opened?.editor.setSourceWrapping(next);
    },
    canUndo: undoable.store,
    canRedo: redoable.store,
    format: (change) => {
      if (opened !== undefined) change(opened.editor);
    },
    insertImage: (image, caption) => {
      images.put(image);
      opened?.editor.insertImage(image.id, caption);
    },
    focus: () => {
      opened?.editor.focus();
    },
    selectedText: () => opened?.editor.selectedText() ?? "",
    bottomCover: (element) => {
      cover = element;
    },
  };
};
