import { type EditorView, WidgetType } from "@codemirror/view";

import type { Widget } from "./looks/look";

const mark = (name: string, text: string): HTMLElement => {
  const element = document.createElement("span");

  element.className = name;
  element.textContent = text;

  return element;
};

/** 箇条書きの記号または番号を描く。 */
export const listMarker = (marker: "bullet" | number): HTMLElement =>
  marker === "bullet"
    ? mark("mde-list-marker mde-bullet", "•")
    : mark("mde-list-marker", `${String(marker)}.`);

const checkbox = (checked: boolean, view: EditorView): HTMLElement => {
  const box = document.createElement("input");

  box.type = "checkbox";
  box.className = "mde-task";
  box.checked = checked;

  box.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });

  box.addEventListener("click", () => {
    const at = view.posAtDOM(box) + 1;

    view.dispatch({
      changes: { from: at, to: at + 1, insert: checked ? " " : "x" },
      userEvent: "input",
    });
  });

  return box;
};

class LookWidget extends WidgetType {
  readonly widget: Widget;

  constructor(widget: Widget) {
    super();
    this.widget = widget;
  }

  override eq(other: LookWidget): boolean {
    return (
      other.widget.type === this.widget.type &&
      (!("quotes" in other.widget) ||
        ("quotes" in this.widget &&
          other.widget.quotes === this.widget.quotes)) &&
      (other.widget.type !== "number" ||
        this.widget.type !== "number" ||
        other.widget.number === this.widget.number) &&
      (other.widget.type !== "task" ||
        this.widget.type !== "task" ||
        other.widget.checked === this.widget.checked)
    );
  }

  override toDOM(view: EditorView): HTMLElement {
    if (this.widget.type === "task") {
      return checkbox(this.widget.checked, view);
    }

    if (this.widget.type === "rule") {
      return mark("mde-rule", "");
    }

    const marker = listMarker(
      this.widget.type === "bullet" ? "bullet" : this.widget.number,
    );

    if (this.widget.quotes > 0) {
      marker.style.setProperty(
        "--mde-marker-quotes",
        String(this.widget.quotes),
      );
    }

    return marker;
  }

  override ignoreEvent(): boolean {
    return this.widget.type === "task";
  }
}

/** `Look` の部品を、CodeMirror の `WidgetType` にする。 */
export const widgetOf = (widget: Widget): WidgetType => new LookWidget(widget);
