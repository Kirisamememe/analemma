import { EditorView } from "@codemirror/view";

const INK = "var(--mde-ink, #1f2328)";
const MUTED = "var(--mde-muted, #667085)";
const TINT = "var(--mde-tint, rgb(31 35 40 / 5%))";
const ACCENT = "var(--mde-accent, #2f6feb)";

const MONO = "var(--mde-font-mono, ui-monospace, 'SF Mono', Menlo, monospace)";

const SANS =
  "var(--mde-font, system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif)";

const SIZE = "var(--mde-font-size, 1rem)";
const LEADING = "var(--mde-line-height, 1.9)";
const MEASURE = "var(--mde-measure, 44rem)";
const SPACE = "var(--mde-space, 1rem)";

const times = (value: string, factor: number): string =>
  `calc(${value} * ${String(factor)})`;

/** WYSIWYG エディタの見た目。 */
export const wysiwygTheme = EditorView.theme({
  "&": { color: INK },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: SANS },
  ".cm-content": {
    maxWidth: MEASURE,
    margin: "0 auto",
    padding: `${times(SPACE, 1.5)} ${times(SPACE, 2)} ${times(SPACE, 10)}`,
    fontSize: SIZE,
    lineHeight: LEADING,
  },
  ".cm-line": { padding: "0" },
  ".mde-heading": { fontWeight: "700", lineHeight: "1.4" },
  ".mde-heading-1": { fontSize: "1.75em" },
  ".mde-heading-2": { paddingTop: times(SPACE, 1.5), fontSize: "1.35em" },
  ".mde-heading-3": { paddingTop: SPACE, fontSize: "1.15em" },
  ".mde-strong": { fontWeight: "700" },
  ".mde-emphasis": { fontStyle: "italic" },
  ".mde-strike": { textDecoration: "line-through", color: MUTED },
  ".mde-code": {
    padding: "0.1em 0.35em",
    borderRadius: "0.3em",
    background: TINT,
    fontFamily: MONO,
    fontSize: "0.88em",
  },
  ".mde-link": {
    color: ACCENT,
    textDecoration: "underline",
    textUnderlineOffset: "0.2em",
  },
  ".mde-footnote": { color: ACCENT, fontSize: "0.8em", verticalAlign: "super" },
});
