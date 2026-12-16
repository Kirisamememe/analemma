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

Object.defineProperty(Document, Symbol.hasInstance, {
  value: (value: unknown) =>
    value instanceof Node && value.nodeType === Node.DOCUMENT_NODE,
});
