import { type RefObject, useCallback, useRef } from "react";

type PendingFocus = {
  /** 取得後に focus を渡すページの番号。 */
  page: number;
  /** 取得を始めたときの focus。 */
  from: Element | null;
};

const FOCUSABLE = "a, input:not([disabled])";

/** 読み込みの後、操作した場所から結果へ focus を移す。 */
export const useImagePageFocus = (
  fallback?: RefObject<HTMLButtonElement | null>,
  isPreview = false,
) => {
  const pendingFocus = useRef<PendingFocus>(undefined);
  const shownList = useRef<HTMLElement>(null);

  const rememberFocus = (page: number): void => {
    pendingFocus.current = { page, from: document.activeElement };
  };

  const focusResult = useCallback(
    (page: number, element: HTMLElement | null): void => {
      const pending = pendingFocus.current;

      if (
        isPreview ||
        element === null ||
        pending?.page !== page ||
        element === pending.from
      ) {
        return;
      }

      pendingFocus.current = undefined;
      const active = document.activeElement;

      if (
        active === pending.from ||
        (active === document.body && pending.from?.isConnected === false)
      ) {
        element.focus();
      }
    },
    [isPreview],
  );

  const focusList = (
    list: HTMLElement | null,
    lastPage: number | undefined,
  ): void => {
    shownList.current = list;

    if (list === null) return;

    focusResult(0, list.querySelector<HTMLElement>(FOCUSABLE));

    if (lastPage !== undefined) {
      const last = Array.from(list.querySelectorAll<HTMLElement>(FOCUSABLE)).at(
        -1,
      );

      focusResult(lastPage, last ?? fallback?.current ?? null);
    }
  };

  const focusFirst = (): void => {
    shownList.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  };

  return { rememberFocus, focusResult, focusList, focusFirst };
};
