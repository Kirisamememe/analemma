import type { ReactNode } from "react";

import { tv } from "./tv";

const item = tv({
  base: "rounded-surface",
  variants: { isSelected: { true: "bg-primary/10" } },
});

/** 行の状態。 */
type ItemState = {
  /** 選んでいるか。 */
  readonly isSelected: boolean;
};

/** `Notice` に渡す値。 */
type Props = {
  /** 知らせの中身。 */
  readonly children: ReactNode;
  /** つまみの長さ。 */
  readonly thumbSize: string;
};

/** 画面の中に知らせを出す部品。 */
export const Notice = ({ children, thumbSize }: Props) => (
  <div
    className="flex gap-2 rounded-control bg-danger/10 px-3 py-1.5"
    style={{ "--scroll-thumb-size": thumbSize }}
  >
    <span className="focus-ring text-danger is-hovered:state-hover" />
    <span className="w-(--scroll-thumb-size) bg-fg/10" />
    <svg className="stroke-(length:--scroll-thumb-size)" />
    <span className="w-1/2 rounded-surface" />
    <span className="-mt-2 -mb-1" />
    <span className="m-auto mx-2 mt-0 mb-auto" />
    <span className="flex gap-x-3 gap-y-6" />
    <span className="px-panel" />
    <span className="mx-panel scroll-px-panel" />
    <span className="my-panel scroll-py-panel py-panel" />
    <span className="whitespace-pre-line" />
    <span className="bg-primary text-on-primary" />
    <span className="bg-danger-strong text-on-danger-strong" />
    <span className="outline-hidden is-focused:focus-ring" />
    <span className="bg-scrim/40 text-on-media" />
    <span className={item({ isSelected: true })} />
    <span className={({ isSelected }: ItemState) => item({ isSelected })} />
    {children}
  </div>
);
