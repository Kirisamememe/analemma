import type { FormatCommands, HeadingLevel } from "./body-editor";

/** 書式のツールバーのボタンで行う操作。 */
export type FormatTool =
  | "undo"
  | "redo"
  | "strong"
  | "emphasis"
  | "strikethrough"
  | "quote"
  | "bullet"
  | "ordered"
  | "task"
  | "link"
  | "image"
  | "table"
  | "code"
  | "fence"
  | "line";

/** 押すと、本文を変える前に Dialog を開く操作。 */
export type DialogTool = Extract<FormatTool, "link" | "image">;

/** 押すとすぐに本文を変える操作。 */
export type DirectTool = Exclude<FormatTool, DialogTool>;

/** 書式のツールバーに並べる操作。 */
export type ToolbarItem = FormatTool | "heading";

/** 書式のツールバーに区切って並べる、操作のまとまり。 */
export const FORMAT_TOOL_GROUPS = [
  ["undo", "redo"],
  ["heading", "strong", "emphasis", "strikethrough"],
  ["quote", "bullet", "ordered", "task"],
  ["link", "image", "table"],
  ["code", "fence", "line"],
] as const satisfies readonly (readonly ToolbarItem[])[];

/** 見出しの選択肢(段落は null)。 */
export const HEADING_CHOICES = [
  null,
  1,
  2,
  3,
  4,
  5,
  6,
] as const satisfies readonly (HeadingLevel | null)[];

/** 見出しの選択肢を見分ける値を返す。 */
export const headingChoiceValue = (level: HeadingLevel | null): string =>
  level === null ? "paragraph" : String(level);

const BLOCKS = {
  table: "|  |  |\n| --- | --- |\n|  |  |",
  fence: "```\n\n```",
  line: "---",
} as const;

/** Dialog を開く操作かを返す。 */
export const isDialogTool = (item: ToolbarItem): item is DialogTool =>
  item === "link" || item === "image";

/** 選んだ見出しの選択肢で、選んだ行を段落か見出しに変える。 */
export const applyHeadingChoice = (
  editor: FormatCommands,
  value: string,
): void => {
  const level = HEADING_CHOICES.find(
    (choice) => headingChoiceValue(choice) === value,
  );

  if (level !== undefined) editor.setHeading(level);
};

/** 押した操作を、本文のエディタで行う。 */
export const applyFormatTool = (
  editor: FormatCommands,
  tool: DirectTool,
): void => {
  switch (tool) {
    case "undo":
      editor.undo();
      return;
    case "redo":
      editor.redo();
      return;
    case "strong":
    case "emphasis":
    case "strikethrough":
    case "code":
      editor.toggleFormat(tool);
      return;
    case "quote":
      editor.toggleQuote();
      return;
    case "bullet":
    case "ordered":
    case "task":
      editor.toggleList(tool);
      return;
    case "table":
    case "fence":
    case "line":
      editor.insertBlock(BLOCKS[tool]);
  }
};
