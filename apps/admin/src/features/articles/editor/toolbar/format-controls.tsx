import { type ReactNode, useState } from "react";

import type { IconName } from "@analemma/ui/primitives/graphics";

import { HistoryToolControl } from "./history-tool-control";
import { ImageInsertion } from "./image-insertion";
import { LinkDialog } from "./link-dialog";

import type { BodyMount } from "@/features/articles/editor/create-body-mount";
import {
  FORMAT_TOOL_GROUPS,
  type FormatTool,
  HEADING_CHOICES,
  type ToolbarItem,
  applyFormatTool,
  applyHeadingChoice,
  headingChoiceValue,
  isDialogTool,
} from "@/features/articles/editor/logic/format-tools";
import { linkTextFrom } from "@/features/articles/editor/logic/link-input";
import { FormatToolButton } from "@/features/articles/ui/editor/toolbar/format-tool-button";
import { FormatToolbar } from "@/features/articles/ui/editor/toolbar/format-toolbar";
import { HeadingMenu } from "@/features/articles/ui/editor/toolbar/heading-menu";
import { useTranslate } from "@/i18n/use-translate";

const ICONS = {
  undo: "undo-2",
  redo: "redo-2",
  strong: "bold",
  emphasis: "italic",
  strikethrough: "strikethrough",
  quote: "text-quote",
  bullet: "list",
  ordered: "list-ordered",
  task: "list-checks",
  link: "link-2",
  image: "image",
  table: "table-2",
  code: "code",
  fence: "square-code",
  line: "minus",
} as const satisfies Record<FormatTool, IconName>;

const LABELS = {
  undo: "articles.editor.format.undo",
  redo: "articles.editor.format.redo",
  strong: "articles.editor.format.strong",
  emphasis: "articles.editor.format.emphasis",
  strikethrough: "articles.editor.format.strikethrough",
  quote: "articles.editor.format.quote",
  bullet: "articles.editor.format.bullet",
  ordered: "articles.editor.format.ordered",
  task: "articles.editor.format.task",
  link: "articles.editor.format.link",
  image: "articles.editor.format.image",
  table: "articles.editor.format.table",
  code: "articles.editor.format.code",
  fence: "articles.editor.format.fence",
  line: "articles.editor.format.line",
} as const satisfies Record<FormatTool, string>;

/** 書式の操作に渡す値。 */
type Props = {
  /** 本文のエディタを付け外しする操作。 */
  mount: Pick<
    BodyMount,
    "canUndo" | "canRedo" | "focus" | "format" | "insertImage" | "selectedText"
  >;
};

/** 書式のボタンを並べ、押した操作を開いているエディタで行う。 */
export const FormatControls = ({ mount }: Props): ReactNode => {
  const t = useTranslate();
  const [isLinking, setIsLinking] = useState(false);
  const [linkCount, setLinkCount] = useState(0); // LinkDialog の key。開くたびに前の入力を消す
  const [linkText, setLinkText] = useState(""); // 開いたときに選んでいた文字。閉じる animation の間も出す
  const [isPickingImage, setIsPickingImage] = useState(false);
  const [imageCount, setImageCount] = useState(0); // ImageInsertion の key。始めるたびに作り直す

  const press = (tool: FormatTool): void => {
    if (tool === "image") {
      setImageCount((count) => count + 1);
      setIsPickingImage(true);

      return;
    }

    if (isDialogTool(tool)) {
      setLinkText(linkTextFrom(mount.selectedText()));
      setLinkCount((count) => count + 1);
      setIsLinking(true);

      return;
    }

    mount.format((editor) => {
      applyFormatTool(editor, tool);
    });
  };

  const headings = HEADING_CHOICES.map((level) => ({
    value: headingChoiceValue(level),
    label:
      level === null
        ? t("articles.editor.format.paragraph")
        : t("articles.editor.format.headingLevel", { level }),
  }));

  const control = (item: ToolbarItem): ReactNode => {
    if (item === "heading") {
      return (
        <HeadingMenu
          key={item}
          label={t("articles.editor.format.heading")}
          options={headings}
          onChoose={(value) => {
            mount.format((editor) => {
              applyHeadingChoice(editor, value);
            });
          }}
        />
      );
    }

    if (item === "undo" || item === "redo") {
      return (
        <HistoryToolControl
          key={item}
          icon={ICONS[item]}
          label={t(LABELS[item])}
          store={item === "undo" ? mount.canUndo : mount.canRedo}
          onPress={() => {
            press(item);
          }}
        />
      );
    }

    return (
      <FormatToolButton
        key={item}
        icon={ICONS[item]}
        label={t(LABELS[item])}
        onPress={() => {
          press(item);
        }}
      />
    );
  };

  const groups = FORMAT_TOOL_GROUPS.map((items) => ({
    key: items[0],
    tools: items.map((item) => control(item)),
  }));

  const closeLink = (resume: () => void): void => {
    setIsLinking(false);
    requestAnimationFrame(resume); // Dialog が focus を放した後で、エディタに focus を渡す
  };

  const closeImage = (resume: () => void): void => {
    setIsPickingImage(false);
    requestAnimationFrame(resume);
  };

  return (
    <>
      <FormatToolbar groups={groups} />
      <LinkDialog
        key={linkCount}
        initialText={linkText}
        isOpen={isLinking}
        onClose={() => {
          closeLink(mount.focus);
        }}
        onInsert={(link) => {
          closeLink(() => {
            mount.format((editor) => {
              editor.insertLink(link);
            });
          });
        }}
      />
      <ImageInsertion
        key={`image:${String(imageCount)}`}
        isOpen={isPickingImage}
        onClose={() => {
          closeImage(mount.focus);
        }}
        onInsert={(image, caption) => {
          closeImage(() => {
            mount.insertImage(image, caption);
          });
        }}
      />
    </>
  );
};
