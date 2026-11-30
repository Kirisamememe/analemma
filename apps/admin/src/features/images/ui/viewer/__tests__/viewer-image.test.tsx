import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { ViewerImage } from "../viewer-image";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const viewerImage = (id: string) => {
  const image = { width: 640, height: 420, url: `/media/${id}/640.avif` };

  return (
    <ViewerImage
      alt="山並み"
      images={[image]}
      key={image.url}
      largest={image}
      smallest={image}
    />
  );
};

describe("ViewerImage", () => {
  test("配信に失敗した画像は手動で取り直し、失敗を繰り返したときは知らせる", async () => {
    renderWithI18n(viewerImage("a"), "ja");
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    await waitFor(() => {
      expect(status.textContent).toContain("画像を読み込んでいます");
    });
    fireEvent.error(screen.getByAltText("山並み"));
    expect(screen.getByRole("alert").textContent).toContain(
      "画像を読み込めませんでした",
    );
    const firstAttempt = screen.getByAltText("山並み");
    fireEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
    fireEvent.load(firstAttempt);
    expect(screen.getByRole("alert")).toBeDefined();
    fireEvent.error(screen.getByAltText("山並み"));
    expect(screen.getByRole("alert").textContent).toContain(
      "まだ読み込めません",
    );
    const retry = screen.getByRole("button", { name: "もう一度試す" });
    retry.focus();
    fireEvent.click(retry);
    fireEvent.load(screen.getByAltText("山並み"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();

    expect(document.activeElement).toBe(screen.getByAltText("山並み"));
  });
});
