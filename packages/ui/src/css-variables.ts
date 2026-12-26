import type { CSSProperties } from "react";

declare module "react" {
  interface CSSProperties {
    /** 画像の縦横比。 */
    "--media-aspect"?: string;
    /** スクロールバーの長さに対するつまみの割合。 */
    "--scroll-thumb-size"?: string;
    /** つまみが動く範囲に対する現在の位置。 */
    "--scroll-thumb-position"?: string;
    /** 縦にスクロールする領域の高さの上限。 */
    "--scroll-view-limit"?: string;
    /** 要素の移動をつなぐ view-transition-name。 */
    "--transition-name"?: string | undefined;
  }
}

/** 部品が style で渡してよい CSS 変数の名前。 */
export type CssVariable = Extract<keyof CSSProperties, `--${string}`>;
