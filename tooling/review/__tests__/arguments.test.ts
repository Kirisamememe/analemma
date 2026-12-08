import { describe, expect, test } from "bun:test";

import {
  type InvalidArguments,
  parseReviewArguments,
  type ReviewArguments,
} from "../arguments";

const problemOf = (parsed: ReviewArguments | InvalidArguments): string =>
  parsed._tag === "Invalid" ? parsed.problem : "引数を読めてしまった";

describe("bun run review の引数を読むこと", () => {
  test("観点と、比べる元のブランチと、レビューするブランチを読むこと", () => {
    const parsed = parseReviewArguments([
      "--perspective",
      "ui",
      "--base",
      "phase/1",
      "--head",
      "claude/admin-foundation",
    ]);

    expect(parsed).toMatchObject({
      _tag: "Parsed",
      perspective: { id: "ui" },
      base: "phase/1",
      head: "claude/admin-foundation",
    });
  });

  test("レビューするブランチを省くと、head を undefined にすること", () => {
    expect(
      parseReviewArguments(["--perspective", "logic", "--base", "phase/1"]),
    ).toMatchObject({ _tag: "Parsed", head: undefined });
  });

  test("--full を値なしで指定したときだけ full を true と読むこと", () => {
    const base = ["--perspective", "logic", "--base", "phase/1"];

    expect(parseReviewArguments([...base, "--full"])).toMatchObject({
      _tag: "Parsed",
      full: true,
    });
    expect(parseReviewArguments(base)).toMatchObject({
      _tag: "Parsed",
      full: false,
    });
    expect(parseReviewArguments([...base, "--full=yes"])._tag).toBe("Invalid");
  });

  test("--head に空の文字列を渡すと、省いたものとして読むこと", () => {
    expect(
      parseReviewArguments([
        "--perspective",
        "logic",
        "--base",
        "phase/1",
        "--head=",
      ]),
    ).toMatchObject({ _tag: "Parsed", head: undefined });
  });

  test("知らない観点は、選べる観点を挙げて断ること", () => {
    const parsed = parseReviewArguments([
      "--perspective",
      "performance",
      "--base",
      "phase/1",
    ]);

    expect(problemOf(parsed)).toContain(
      "architecture・logic・security・wording・coherence・accessibility・ui",
    );
  });

  test("architecture は --reviewer に決めた名前のどれかを必須とし、対応するモデルを解決すること", () => {
    expect(
      parseReviewArguments([
        "--perspective",
        "architecture",
        "--reviewer",
        "astra",
        "--base",
        "phase/4",
      ]),
    ).toMatchObject({
      _tag: "Parsed",
      perspective: { id: "architecture" },
      reviewer: { runner: "codex", model: "gpt-6.2-astra", effort: "xhigh" },
    });

    expect(
      parseReviewArguments([
        "--perspective",
        "architecture",
        "--reviewer",
        "opus",
        "--base",
        "phase/4",
      ]),
    ).toMatchObject({
      _tag: "Parsed",
      perspective: { id: "architecture" },
      reviewer: { runner: "claude", model: "opus", effort: "high" },
    });

    expect(
      problemOf(
        parseReviewArguments([
          "--perspective",
          "architecture",
          "--base",
          "phase/4",
        ]),
      ),
    ).toContain("astra・neon・opus・opus-xhigh");

    expect(
      problemOf(
        parseReviewArguments([
          "--perspective",
          "architecture",
          "--reviewer",
          "unknown",
          "--base",
          "phase/4",
        ]),
      ),
    ).toContain("astra・neon・opus・opus-xhigh");
  });

  test("モデルが固定の観点に --reviewer を渡すと断ること", () => {
    expect(
      problemOf(
        parseReviewArguments([
          "--perspective",
          "logic",
          "--reviewer",
          "neon",
          "--base",
          "phase/4",
        ]),
      ),
    ).toContain("--reviewer");
  });

  test("観点を省くと断ること", () => {
    expect(parseReviewArguments(["--base", "phase/1"])._tag).toBe("Invalid");
  });

  test("比べる元のブランチを省くか、空にすると断ること", () => {
    expect(problemOf(parseReviewArguments(["--perspective", "ui"]))).toContain(
      "--base",
    );
    expect(
      parseReviewArguments(["--perspective", "ui", "--base", ""])._tag,
    ).toBe("Invalid");
  });

  test("知らない option と、option でない引数を断ること", () => {
    expect(
      parseReviewArguments([
        "--perspective",
        "ui",
        "--base",
        "phase/1",
        "--model",
        "composer-2.5",
      ])._tag,
    ).toBe("Invalid");
    expect(
      parseReviewArguments(["--perspective", "ui", "--base", "phase/1", "x"])
        ._tag,
    ).toBe("Invalid");
  });

  test("--max-rounds で観点の上限以下の整数だけを受け付けること", () => {
    const base = [
      "--perspective",
      "architecture",
      "--reviewer",
      "neon",
      "--base",
      "phase/4",
    ];

    expect(parseReviewArguments([...base, "--max-rounds", "1"])).toMatchObject({
      _tag: "Parsed",
      maxRounds: 1,
    });
    expect(parseReviewArguments([...base, "--max-rounds", "2"])).toMatchObject({
      _tag: "Parsed",
      maxRounds: 2,
    });
    expect(parseReviewArguments(base)).toMatchObject({
      _tag: "Parsed",
      maxRounds: undefined,
    });
    expect(parseReviewArguments([...base, "--max-rounds", "0"])._tag).toBe(
      "Invalid",
    );
    expect(parseReviewArguments([...base, "--max-rounds", "3"])._tag).toBe(
      "Invalid",
    );
    expect(parseReviewArguments([...base, "--max-rounds", "abc"])._tag).toBe(
      "Invalid",
    );
  });

  test("--stack は architecture 観点だけで受け付けること", () => {
    expect(
      parseReviewArguments([
        "--perspective",
        "architecture",
        "--reviewer",
        "neon",
        "--base",
        "phase/4",
        "--stack",
      ]),
    ).toMatchObject({ _tag: "Parsed", stack: true });

    expect(
      problemOf(
        parseReviewArguments([
          "--perspective",
          "logic",
          "--base",
          "phase/4",
          "--stack",
        ]),
      ),
    ).toContain("--stack");
  });
});
