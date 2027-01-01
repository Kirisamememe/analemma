import {
  ArrowDown,
  ArrowDownWideNarrow,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronsUpDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CloudAlert,
  CloudUpload,
  Copy,
  Diff,
  Ellipsis,
  Eye,
  EyeOff,
  FileText,
  Funnel,
  FunnelX,
  GripVertical,
  Globe,
  Hash,
  House,
  ImageIcon,
  ImageOff,
  Info,
  KeyRound,
  Languages,
  Layers,
  List,
  Tags,
  Tag,
  LoaderCircle,
  LogOut,
  Menu,
  Minus,
  Monitor,
  Moon,
  Newspaper,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RotateCw,
  ShieldCheck,
  SquareCheck,
  SquareChevronDown,
  Sun,
  TextAlignStart,
  Trash2,
  Type,
  CloudCheck,
  FileCodeCorner,
  FilePenLine,
  MoveHorizontal,
  TextWrap,
  Undo2,
  Redo2,
  Heading,
  Bold,
  Italic,
  Strikethrough,
  TextQuote,
  ListOrdered,
  ListChecks,
  Link2,
  Table2,
  Code,
  SquareCode,
  X,
} from "lucide-react";
import type { ReactNode } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const ICONS = {
  "arrow-down": ArrowDown,
  "arrow-down-wide-narrow": ArrowDownWideNarrow,
  "arrow-left-right": ArrowLeftRight,
  "arrow-right": ArrowRight,
  "arrow-up": ArrowUp,
  calendar: Calendar,
  check: Check,
  "chevron-down": ChevronDown,
  "chevron-up": ChevronUp,
  "chevron-left": ChevronLeft,
  "chevrons-up-down": ChevronsUpDown,
  "chevron-right": ChevronRight,
  "circle-alert": CircleAlert,
  "circle-check": CircleCheck,
  "cloud-alert": CloudAlert,
  "cloud-upload": CloudUpload,
  copy: Copy,
  diff: Diff,
  ellipsis: Ellipsis,
  eye: Eye,
  "eye-off": EyeOff,
  "file-text": FileText,
  funnel: Funnel,
  "funnel-x": FunnelX,
  "grip-vertical": GripVertical,
  globe: Globe,
  hash: Hash,
  house: House,
  image: ImageIcon,
  "image-off": ImageOff,
  info: Info,
  "key-round": KeyRound,
  languages: Languages,
  layers: Layers,
  list: List,
  tags: Tags,
  tag: Tag,
  "loader-circle": LoaderCircle,
  "shield-check": ShieldCheck,
  "square-check": SquareCheck,
  "square-chevron-down": SquareChevronDown,
  "log-out": LogOut,
  menu: Menu,
  minus: Minus,
  monitor: Monitor,
  moon: Moon,
  newspaper: Newspaper,
  plus: Plus,
  "rotate-cw": RotateCw,
  sun: Sun,
  pencil: Pencil,
  pin: Pin,
  "pin-off": PinOff,
  "trash-2": Trash2,
  "cloud-check": CloudCheck,
  "file-code-corner": FileCodeCorner,
  "file-pen-line": FilePenLine,
  "move-horizontal": MoveHorizontal,
  "text-align-start": TextAlignStart,
  "text-wrap": TextWrap,
  type: Type,
  "undo-2": Undo2,
  "redo-2": Redo2,
  heading: Heading,
  bold: Bold,
  italic: Italic,
  strikethrough: Strikethrough,
  "text-quote": TextQuote,
  "list-ordered": ListOrdered,
  "list-checks": ListChecks,
  "link-2": Link2,
  "table-2": Table2,
  code: Code,
  "square-code": SquareCode,
  x: X,
};

/** 使えるアイコンの名前。 */
export type IconName = keyof typeof ICONS;

const icon = tv({
  base: "shrink-0",
  variants: {
    size: {
      xs: "size-icon-xs",
      sm: "size-icon-sm",
      md: "size-icon",
      lg: "size-icon-lg",
      xl: "size-icon-xl",
    },
  },
});

const STROKE_WIDTHS = { xs: 2, sm: 2, md: 1.75, lg: 1.5, xl: 1.5 } as const; // viewBox(24)の中の太さ。描くと 1〜1.5px

const ICON_PIXELS = { xs: 12, sm: 14, md: 16, lg: 20, xl: 24 } as const;

/** アイコンに渡す値。 */
type Props = {
  /** アイコンの名前。 */
  name: IconName;
  /** 大きさ(12・14・16・20・24px)。 */
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  /** 線の太さ。 */
  weight?: "regular" | "bold";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
};

/** 文字や操作に添える装飾のアイコン。 */
export const Icon = ({
  name,
  size = "md",
  weight = "regular",
  className,
}: Props): ReactNode => {
  const Glyph = ICONS[name];

  return (
    <Glyph
      aria-hidden="true"
      className={icon({ size, className })}
      strokeWidth={
        weight === "bold" ? (1.5 * 24) / ICON_PIXELS[size] : STROKE_WIDTHS[size]
      }
    />
  );
};
