import type {
  BodyEditor,
  BodyEditorOptions,
  BodyImageMap,
} from "@/features/articles/editor/logic/body-editor";
import type { PreviewAccess } from "@/features/articles/preview/logic/preview-access";
import {
  EMPTY_SELECTION_AND_HISTORY,
  IDLE_FORMAT_COMMANDS,
} from "@/testing/idle-format-commands";

/** 作り物のエディタを開いた記録。 */
export type OpenedBodyEditor = {
  /** 本文を書き換え、変わったことを知らせる。 */
  readonly write: (body: string) => void;
  /** 今の本文を返す。 */
  readonly value: () => string;
  /** タイトルの欄から本文の H1 に書いた文字を、書いた順に返す。 */
  readonly headings: () => readonly string[];
  /** 本文に書いてあるのに一覧に無い画像の ID を知らせる。 */
  readonly requestImage: (id: string) => void;
  /** 描く画像の一覧を、受け取った順に返す。 */
  readonly imageMaps: () => readonly BodyImageMap[];
  /** 片付けられたか。 */
  readonly isDestroyed: () => boolean;
};

const HEADING = /^# (.*)$/mv;

/** 開いた回数を数える、作り物の本文のエディタ。 */
export const createFakeBodyEditors = () => {
  const opened: OpenedBodyEditor[] = [];

  const open = ({
    doc,
    onChange,
    onMissingImage,
  }: BodyEditorOptions): BodyEditor => {
    let text = doc;
    let destroyed = false;
    const headings: string[] = [];
    const imageMaps: BodyImageMap[] = [];

    opened.push({
      write: (body) => {
        text = body;
        onChange();
      },
      value: () => text,
      headings: () => headings,
      requestImage: onMissingImage,
      imageMaps: () => imageMaps,
      isDestroyed: () => destroyed,
    });

    return {
      ...IDLE_FORMAT_COMMANDS,
      ...EMPTY_SELECTION_AND_HISTORY,
      canUndo: () => text !== doc,
      focus: () => undefined,
      insertImage: () => undefined,
      source: document.createElement("div"),
      wysiwyg: document.createElement("div"),
      value: () => text,
      length: () => text.length,
      setSourceWrapping: () => undefined,
      markSaved: () => undefined,
      setImages: (images) => {
        imageMaps.push(images);
      },
      firstHeading: () => HEADING.exec(text)?.[1] ?? null,
      setFirstHeading: (title) => {
        headings.push(title);
        text = HEADING.test(text)
          ? text.replace(HEADING, `# ${title}`)
          : `# ${title}\n\n${text}`;
        onChange();
      },
      destroy: () => {
        destroyed = true;
      },
    };
  };

  return { opened, open };
};

/** プレビューの操作を受けても、何もしない。 */
const ignore = (): void => undefined;

/** 本文が使う画像を無しとする。 */
const imageIds = (): string[] => [];

/** 本文を、書いた文字のまま描く。 */
const render: PreviewAccess["format"]["render"] = ({ source }) => source;

/** プレビューを使わないテストで、編集の画面に渡す閉じたプレビュー。 */
export const CLOSED_PREVIEW: PreviewAccess = {
  isOpen: false,
  open: ignore,
  close: ignore,
  onPublished: ignore,
  back: null,
  format: { imageIds, render },
};
