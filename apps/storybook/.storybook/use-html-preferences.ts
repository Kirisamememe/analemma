import { useLayoutEffect } from "react";

import type { Theme } from "@/preferences/theme";

type LocaleSource = {
  /** 現在の言語。 */
  readonly language: string;
  /** 言語の変更を購読する。 */
  readonly on: (
    event: "languageChanged",
    listener: (language: string) => void,
  ) => void;
  /** 言語の変更の購読を外す。 */
  readonly off: (
    event: "languageChanged",
    listener: (language: string) => void,
  ) => void;
};

type HtmlPreferences = {
  /** story が使う i18next の instance。 */
  readonly i18n: LocaleSource;
  /** story に見える文の言語。 */
  readonly contentLang: string | undefined;
  /** 配色。 */
  readonly theme: Exclude<Theme, "system">;
};

/** html に story の言語と配色を設定する。 */
export const useHtmlPreferences = ({
  i18n,
  contentLang,
  theme,
}: HtmlPreferences): void => {
  useLayoutEffect(() => {
    document.documentElement.dataset["theme"] = theme;

    if (contentLang !== undefined) {
      document.documentElement.lang = contentLang;

      return undefined;
    }

    const sync = (language: string): void => {
      document.documentElement.lang = language;
    };

    sync(i18n.language);
    i18n.on("languageChanged", sync);

    return () => {
      i18n.off("languageChanged", sync);
    };
  }, [i18n, contentLang, theme]);
};
