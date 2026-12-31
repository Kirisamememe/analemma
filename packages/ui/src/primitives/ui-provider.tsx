import type { ReactNode } from "react";
import { I18nProvider, RouterProvider } from "react-aria-components";

import {
  ToastProvider,
  type ToastStore,
} from "@analemma/ui/primitives/overlays";

/** `UiProvider` に渡す値。 */
type Props = {
  /** React Aria Components の内蔵の文言と、日付や数値の書式を決めるロケール(`ja-JP` など)。 */
  locale: string;
  /** 部品のリンクが、行き先へ移るときに呼ぶ関数。 */
  navigate: (href: string) => void;
  /** 知らせ(Toast)を閉じるボタンの、アクセシブルな名前。 */
  toastCloseLabel: string;
  /** 外部から共有する Toast のストア。 */
  toastStore?: ToastStore | undefined;
  /** 中身。 */
  children: ReactNode;
};

/** 部品に、言語・行き先へ移る関数・知らせを閉じるボタンの名前を渡す Provider。 */
export const UiProvider = ({
  locale,
  navigate,
  toastCloseLabel,
  toastStore,
  children,
}: Props): ReactNode => (
  <RouterProvider navigate={navigate}>
    <I18nProvider locale={locale}>
      <ToastProvider closeLabel={toastCloseLabel} store={toastStore}>
        {children}
      </ToastProvider>
    </I18nProvider>
  </RouterProvider>
);
