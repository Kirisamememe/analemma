import { createContext, type RefObject } from "react";

/** 画面の上の帯と、画面の中身が埋める帯の中の場所。 */
type PageBar = {
  /** 帯の要素。 */
  readonly bar: RefObject<HTMLElement | null>;
  /** 戻るリンクの中の、画面の名前を出す場所。 */
  readonly titleSlot: HTMLElement | null;
  /** 帯の右端の、操作を出す場所。 */
  readonly actionsSlot: HTMLElement | null;
  /** 画面の見出しが、帯の下にすべて隠れているか。 */
  readonly isHeadingPast: boolean;
  /** 画面の名前を出す場所を登録する関数。 */
  readonly setTitleSlot: (slot: HTMLElement | null) => void;
  /** 見出しが隠れているかを知らせる関数。 */
  readonly setIsHeadingPast: (isPast: boolean) => void;
};

/** 画面の中身から、帯の中の場所を読むための context。 */
export const PageBarContext = createContext<PageBar>({
  bar: { current: null },
  titleSlot: null,
  actionsSlot: null,
  isHeadingPast: false,
  setTitleSlot: () => undefined,
  setIsHeadingPast: () => undefined,
});
