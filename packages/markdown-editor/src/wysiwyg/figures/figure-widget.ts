import { type EditorView, WidgetType } from "@codemirror/view";

import { figureHeight, type FigureSizes } from "./figure-metrics";
import type { Figure } from "./figure-plan";

const UNKNOWN_HEIGHT = -1;

class FigureWidget extends WidgetType {
  readonly figure: Figure;

  readonly sizes: FigureSizes;

  constructor(figure: Figure, sizes: FigureSizes) {
    super();
    this.figure = figure;
    this.sizes = sizes;
  }

  override eq(other: FigureWidget): boolean {
    return (
      other.figure.src === this.figure.src &&
      other.figure.alt === this.figure.alt &&
      other.figure.width === this.figure.width &&
      other.figure.height === this.figure.height &&
      other.sizes.contentWidth === this.sizes.contentWidth &&
      other.sizes.padding === this.sizes.padding
    );
  }

  override get estimatedHeight(): number {
    const { height, width } = this.figure;

    return width === undefined || height === undefined
      ? UNKNOWN_HEIGHT
      : figureHeight({ width, height }, this.sizes);
  }

  override toDOM(view: EditorView): HTMLElement {
    const wrapper = document.createElement("div");
    const image = document.createElement("img");
    const { alt, height, src, width } = this.figure;

    wrapper.className = "mde-figure";
    image.src = src;
    image.alt = alt;

    if (width !== undefined && height !== undefined) {
      image.width = width;
      image.height = height;
    }

    wrapper.append(image);

    wrapper.addEventListener("mousedown", (event) => {
      event.preventDefault();
      view.focus();

      view.dispatch({
        selection: { anchor: view.posAtDOM(wrapper) },
        userEvent: "select.pointer",
      });
    });

    return wrapper;
  }
}

/** 行の上に画像を描く、CodeMirror の `WidgetType` を作る。 */
export const figureWidget = (figure: Figure, sizes: FigureSizes): WidgetType =>
  new FigureWidget(figure, sizes);
