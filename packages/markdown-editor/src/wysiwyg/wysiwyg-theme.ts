import { EditorView } from "@codemirror/view";

const INK = "var(--mde-ink, #1f2328)";
const MUTED = "var(--mde-muted, #667085)";
const TINT = "var(--mde-tint, rgb(31 35 40 / 5%))";
const ACCENT = "var(--mde-accent, #2f6feb)";

const MONO = "var(--mde-font-mono, ui-monospace, 'SF Mono', Menlo, monospace)";

const SANS =
  "var(--mde-font, system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif)";

/** WYSIWYG エディタの見た目。 */
export const wysiwygTheme = EditorView.theme({
  "&": { color: INK },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: SANS },
  ".cm-content": {
    maxWidth: "44rem",
    margin: "0 auto",
    padding: "1.5rem 2rem 10rem",
    fontSize: "1rem",
    lineHeight: "1.9",
  },
  ".cm-line": { padding: "0" },
  ".mde-heading": { fontWeight: "700", lineHeight: "1.4" },
  ".mde-heading-1": { fontSize: "1.75rem" },
  ".mde-heading-2": { paddingTop: "1.5rem", fontSize: "1.35rem" },
  ".mde-heading-3": { paddingTop: "1rem", fontSize: "1.15rem" },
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
