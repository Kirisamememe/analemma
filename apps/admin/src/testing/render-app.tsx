import type { QueryClient } from "@tanstack/react-query";
import type { RouterHistory } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import type { i18n as I18n } from "i18next";

import { App } from "@/app";
import { createI18n } from "@/i18n/create-i18n";
import type { Locale } from "@/i18n/locales";
import { type TestAppOptions, createTestApp } from "@/testing/create-test-app";

/** 描く管理画面の条件。 */
export type RenderAppOptions = TestAppOptions & {
  /** 画面の言語。 */
  readonly locale?: Locale;
};

/** 描いた管理画面と、確かめるためのもの。 */
export type RenderedApp = {
  /** 画面の履歴。 */
  readonly history: RouterHistory;
  /** 呼ばれた procedure のパスの並び。 */
  readonly calls: readonly string[];
  /** server の状態を持つ query client(何を持っているかを確かめるときに使う)。 */
  readonly queryClient: QueryClient;
  /** 画面の言語と訳を持つ i18next の instance。 */
  readonly i18n: I18n;
};

/** fake の server と認証器につないだ管理画面の全体を描く。 */
export const renderApp = ({
  locale = "ja",
  ...options
}: RenderAppOptions): RenderedApp => {
  const { history, calls, router, queryClient } = createTestApp(options);
  const i18n = createI18n(locale);

  render(<App i18n={i18n} queryClient={queryClient} router={router} />);

  return { history, calls, queryClient, i18n };
};
