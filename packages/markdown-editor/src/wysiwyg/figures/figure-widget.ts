import { type EditorView, WidgetType } from "@codemirror/view";

import { sameContext, wrapBlock } from "../blocks/block-dom";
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
      this.matchesContext(other) &&
      other.figure.src === this.figure.src &&
      other.figure.alt === this.figure.alt &&
      other.figure.width === this.figure.width &&
      other.figure.height === this.figure.height &&
      other.sizes.contentWidth === this.sizes.contentWidth &&
      other.sizes.maxHeight === this.sizes.maxHeight &&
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

    wrapper.className = "mde-figure";
    this.fill(image);
    wrapper.append(image);

    const block = wrapBlock(wrapper, this.figure.context);

    block.addEventListener("mousedown", (event) => {
      event.preventDefault();
      view.focus();

      view.dispatch({
        selection: { anchor: view.posAtDOM(block) + this.figure.offset },
        userEvent: "select.pointer",
      });
    });

    return block;
  }

  override updateDOM(
    dom: HTMLElement,
    ...[, previous]: [EditorView, this]
  ): boolean {
    const image = dom.querySelector("img");

    if (image === null || !this.matchesContext(previous)) {
      return false;
    }

    this.fill(image);

    return true;
  }

  private matchesContext(other: FigureWidget): boolean {
    return (
      other.figure.offset === this.figure.offset &&
      sameContext(other.figure.context, this.figure.context)
    );
  }

  fill(image: HTMLImageElement): void {
    const { alt, height, src, width } = this.figure;

    if (image.getAttribute("src") !== src) {
      image.setAttribute("src", src);
    }

    image.setAttribute("alt", alt);

    if (width === undefined || height === undefined) {
      image.removeAttribute("width");
      image.removeAttribute("height");
    } else {
      image.setAttribute("width", String(width));
      image.setAttribute("height", String(height));
    }
  }
}

/** 行の上に画像を描く、CodeMirror の `WidgetType` を作る。 */
export const figureWidget = (figure: Figure, sizes: FigureSizes): WidgetType =>
  new FigureWidget(figure, sizes);
