import { describe, expect, test } from "bun:test";

import { parseVisualDiffArguments } from "../arguments";

describe("parseVisualDiffArguments", () => {
  test("既定値で --base だけの引数を解釈できること", () => {
    const parsed = parseVisualDiffArguments(["--base", "origin/phase/4"]);

    expect(parsed).toEqual({
      _tag: "Valid",
      base: "origin/phase/4",
      head: undefined,
      filter: undefined,
      viewports: [360, 1280],
      themes: ["light", "dark"],
      browsers: ["chromium"],
      concurrency: 4,
      threshold: 0.1,
      noCache: false,
    });
  });

  test("すべてのオプションを指定して解釈できること", () => {
    const parsed = parseVisualDiffArguments([
      "--base",
      "origin/phase/4",
      "--head",
      "HEAD",
      "--filter",
      "list-filters|page-module",
      "--viewports",
      "360,768,360",
      "--themes",
      "dark",
      "--browsers",
      "chromium,webkit",
      "--concurrency",
      "2",
      "--threshold",
      "0.05",
      "--no-cache",
    ]);

    expect(parsed._tag).toBe("Valid");

    if (parsed._tag !== "Valid") {
      return;
    }

    expect(parsed.head).toBe("HEAD");
    expect(parsed.filter?.test("components-list-filters")).toBe(true);
    expect(parsed.viewports).toEqual([360, 768]);
    expect(parsed.themes).toEqual(["dark"]);
    expect(parsed.browsers).toEqual(["chromium", "webkit"]);
    expect(parsed.concurrency).toBe(2);
    expect(parsed.threshold).toBe(0.05);
    expect(parsed.noCache).toBe(true);
  });

  test("--base が無い場合や不正な値を拒否すること", () => {
    expect(parseVisualDiffArguments([])._tag).toBe("Invalid");
    expect(
      parseVisualDiffArguments(["--base", "main", "--viewports", "300"])._tag,
    ).toBe("Invalid");
    expect(
      parseVisualDiffArguments(["--base", "main", "--themes", "sepia"])._tag,
    ).toBe("Invalid");
    expect(
      parseVisualDiffArguments(["--base", "main", "--browsers", "firefox"])
        ._tag,
    ).toBe("Invalid");
    expect(
      parseVisualDiffArguments(["--base", "main", "--concurrency", "0"])._tag,
    ).toBe("Invalid");
    expect(
      parseVisualDiffArguments(["--base", "main", "--threshold", "2"])._tag,
    ).toBe("Invalid");
    expect(parseVisualDiffArguments(["--unknown", "value"])._tag).toBe(
      "Invalid",
    );
  });
});
