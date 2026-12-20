import { type ReactNode, type RefObject, useSyncExternalStore } from "react";

import { focusFirstInvalidField } from "@analemma/ui/primitives/form-fields";
import { RefAnchor } from "@analemma/ui/primitives/ref-anchor";

import type { ServerErrorStore } from "../hooks/server-error-context";

type Props = {
  /** server が断った誤りを購読する store。 */
  store: ServerErrorStore;
  /** 最初の誤りの欄を探すフォーム要素の参照。 */
  container: RefObject<HTMLFormElement | null>;
};

const initialRevision = (): number => 0;

/** server が断った誤りが反映された直後に、最初の誤りの欄へ focus を移す。 */
export const ServerErrorFocus = ({ store, container }: Props): ReactNode => {
  const revision = useSyncExternalStore(
    store.subscribeRevision,
    store.getRevision,
    initialRevision,
  );

  const focus = (node: HTMLSpanElement | null): void => {
    if (node !== null && revision > 0) {
      focusFirstInvalidField(container.current);
    }
  };

  return <RefAnchor ref={focus} />;
};
