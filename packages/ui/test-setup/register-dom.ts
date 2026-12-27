import { GlobalRegistrator } from "@happy-dom/global-registrator";

type TransitionOptions = {
  /** DOM を更新する関数。 */
  readonly update: () => void;
};

GlobalRegistrator.register({ url: "http://localhost:5173/" });

Object.defineProperty(document, "startViewTransition", {
  value: ({ update }: TransitionOptions) => {
    update();
  },
});

const INSPECTED_HTML_LIMIT = 200;

Object.defineProperty(
  Node.prototype,
  Symbol.for("nodejs.util.inspect.custom"),
  {
    configurable: true,
    value(this: Node) {
      return this instanceof Element
        ? this.outerHTML.slice(0, INSPECTED_HTML_LIMIT)
        : this.nodeName;
    },
  },
);

Object.defineProperty(Document, Symbol.hasInstance, {
  value: (value: unknown) =>
    value instanceof Node && value.nodeType === Node.DOCUMENT_NODE,
});

Object.defineProperty(Selection.prototype, "collapse", {
  configurable: true,
  value(this: Selection, node: Node | null, offset = 0) {
    const isSamePosition =
      this.isCollapsed &&
      this.anchorNode === node &&
      this.anchorOffset === offset;

    if (node === null) {
      this.removeAllRanges();
    } else if (!isSamePosition) {
      this.setBaseAndExtent(node, offset, node, offset);
    }
  },
});
