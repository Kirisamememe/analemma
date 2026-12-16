import type {
  BodyEditor,
  BodyEditorOptions,
} from "@/features/articles/editor/logic/body-editor";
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
  /** 片付けられたか。 */
  readonly isDestroyed: () => boolean;
};

const HEADING = /^# (.*)$/mv;

/** 開いた回数を数える、作り物の本文のエディタ。 */
export const createFakeBodyEditors = () => {
  const opened: OpenedBodyEditor[] = [];

  const open = ({ doc, onChange }: BodyEditorOptions): BodyEditor => {
    let text = doc;
    let destroyed = false;
    const headings: string[] = [];

    opened.push({
      write: (body) => {
        text = body;
        onChange();
      },
      value: () => text,
      headings: () => headings,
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
      setImages: () => undefined,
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
