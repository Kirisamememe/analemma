import type {
  BodyEditor,
  FormatCommands,
} from "@/features/articles/editor/logic/body-editor";

/** 何もしない。 */
const ignore = (): void => undefined;

/** 何も選んでいないことを返す。 */
const nothingSelected = (): string => "";

/** できないことを返す。 */
const unavailable = (): boolean => false;

/** 何もしない、本文の書式の操作。 */
export const IDLE_FORMAT_COMMANDS: FormatCommands = {
  toggleFormat: ignore,
  toggleQuote: ignore,
  toggleList: ignore,
  setHeading: ignore,
  insertBlock: ignore,
  insertLink: ignore,
  undo: ignore,
  redo: ignore,
};

/** 何も選んでおらず、取り消しもやり直しもできない、本文のエディタ。 */
export const EMPTY_SELECTION_AND_HISTORY: Pick<
  BodyEditor,
  "selectedText" | "canUndo" | "canRedo"
> = {
  selectedText: nothingSelected,
  canUndo: unavailable,
  canRedo: unavailable,
};
