import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { ArticlePreviewBody } from "../article-preview-body";

afterEach(cleanup);

const IMAGE_ID = "019b0000-0000-7000-8000-000000000001";

const IMAGES = new Map([
  [IMAGE_ID, { src: "/media/a.avif", width: 640, height: 320, alt: "雪道" }],
]);

const MISSING = {
  src: "/media/m.svg",
  width: 1200,
  height: 800,
  alt: "画像がありません",
};

const FOOTNOTES = {
  heading: "脚注",
  back: (footnote: number) => `脚注 ${String(footnote)} の参照へ戻る`,
};

const renderBody = (source: string): void => {
  render(
    <ArticlePreviewBody
      footnotes={FOOTNOTES}
      images={IMAGES}
      missing={MISSING}
      source={source}
    />,
  );
};

describe("ArticlePreviewBody", () => {
  test("見出し・表・コードブロックを、公開サイトと同じ要素で描く", () => {
    renderBody(
      "# 冬の朝\n\n| a | b |\n| :- | -: |\n| 1 | 2 |\n\n```ts\nx\n```",
    );

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "冬の朝",
    );
    expect(screen.getAllByRole("cell")).toHaveLength(2);
    expect(screen.getByText("x").tagName).toBe("CODE");
  });

  test("画像の directive を、一覧の画像とキャプションで描く", () => {
    renderBody(`::image[朝の光]{#${IMAGE_ID}}`);

    expect(screen.getByRole("img", { name: "雪道" }).getAttribute("src")).toBe(
      "/media/a.avif",
    );
    expect(screen.getByText("朝の光").tagName).toBe("FIGCAPTION");
  });

  test("一覧に無い画像の所には、専用の画像をキャプションと一緒に描く", () => {
    renderBody("::image[消えた朝]{#019b0000-0000-7000-8000-0000000000ff}");

    expect(
      screen.getByRole("img", { name: "画像がありません" }).getAttribute("src"),
    ).toBe(MISSING.src);
    expect(screen.getByText("消えた朝")).toBeDefined();
  });

  test("許可していない HTML は、要素にしない", () => {
    renderBody(
      '<iframe title="枠"></iframe><img src="x" onerror="alert(1)" alt="絵">\n\n<form aria-label="送る"></form>',
    );

    expect(screen.queryByTitle("枠")).toBeNull();
    expect(screen.queryByRole("form")).toBeNull();
    expect(
      screen.getByRole("img", { name: "絵" }).hasAttribute("onerror"),
    ).toBe(false);
  });

  test("外へのリンクは別のタブで開き、脚注へのリンクはその場で移る", () => {
    renderBody("[外](https://example.test/) の話[^1]\n\n[^1]: 注");

    expect(
      screen.getByRole("link", { name: "外" }).getAttribute("target"),
    ).toBe("_blank");
    expect(screen.getByRole("link", { name: "1" }).hasAttribute("target")).toBe(
      false,
    );
    expect(
      screen.getByRole("link", { name: "脚注 1 の参照へ戻る" }),
    ).toBeDefined();
  });
});
