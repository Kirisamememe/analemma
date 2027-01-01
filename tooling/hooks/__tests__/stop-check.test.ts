import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = "tooling/hooks/stop-check.ts";
const temporaryRoot = mkdtempSync(join(tmpdir(), "analemma-stop-check-"));

afterAll(() => {
  rmSync(temporaryRoot, { recursive: true, force: true });
});

const git = (cwd: string, ...args: string[]): void => {
  const result = spawnSync(
    "git",
    [
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.invalid",
      "-c",
      "core.hooksPath=/dev/null",
      ...args,
    ],
    { cwd, encoding: "utf8" },
  );

  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} が失敗した:${result.stderr}`);
  }
};

/** 1つのリポジトリの、2つの作業ツリー。 */
type Checkouts = {
  /** hook のスクリプトを流す、メインの checkout。 */
  readonly main: string;
  /** セッションが作業する worktree。 */
  readonly worktree: string;
};

const makeCheckouts = (name: string): Checkouts => {
  const main = join(temporaryRoot, name, "main");
  const worktree = join(temporaryRoot, name, "worktree");

  mkdirSync(join(main, "tooling/hooks"), { recursive: true });
  copyFileSync(
    join(import.meta.dirname, "../stop-check.ts"),
    join(main, SCRIPT),
  );
  writeFileSync(
    join(main, "package.json"),
    JSON.stringify({
      scripts: { check: "touch checked && test ! -e broken" },
    }),
  );
  git(main, "init", "--quiet");
  git(main, "add", ".");
  git(main, "commit", "--quiet", "--message", "chore: 始める");
  git(main, "worktree", "add", "--quiet", "--detach", worktree);

  return { main, worktree };
};

const change = (checkout: string, file = "changed"): void => {
  writeFileSync(join(checkout, file), "");
};

const isChecked = (checkout: string): boolean =>
  existsSync(join(checkout, "checked"));

/** hook が標準入力で受け取るもの。 */
type HookInput = {
  /** セッションが今いるフォルダ。 */
  readonly cwd: string;
  /** hook に一度止められた後の、2回目の Stop か。 */
  readonly stop_hook_active?: boolean;
};

const stop = (main: string, input: HookInput) =>
  spawnSync("bun", [join(main, SCRIPT)], {
    cwd: main,
    input: JSON.stringify(input),
    encoding: "utf8",
  });

describe("作業の終わりの check", () => {
  test("メインの checkout から流しても、セッションの worktree を確かめること", () => {
    const { main, worktree } = makeCheckouts("worktree");

    change(worktree);

    expect(stop(main, { cwd: worktree })).toMatchObject({
      status: 0,
      stdout: "",
    });
    expect(isChecked(worktree)).toBe(true);
    expect(isChecked(main)).toBe(false);
  });

  test("セッションの worktree に変更が無ければ、メインの checkout に変更があっても流さないこと", () => {
    const { main, worktree } = makeCheckouts("clean");

    change(main);

    expect(stop(main, { cwd: worktree })).toMatchObject({
      status: 0,
      stdout: "",
    });
    expect(isChecked(worktree)).toBe(false);
    expect(isChecked(main)).toBe(false);
  });

  test("セッションが worktree の中のフォルダにいても、worktree の全体を確かめること", () => {
    const { main, worktree } = makeCheckouts("nested");
    const nested = join(worktree, "packages/client");

    mkdirSync(nested, { recursive: true });
    change(worktree);
    stop(main, { cwd: nested });

    expect(isChecked(worktree)).toBe(true);
  });

  test("セッションがメインの checkout にいれば、メインの checkout を確かめること", () => {
    const { main } = makeCheckouts("main");

    change(main);
    stop(main, { cwd: main });

    expect(isChecked(main)).toBe(true);
  });

  test.each([
    {
      name: "git のリポジトリの外",
      makeFolder: () => mkdtempSync(join(temporaryRoot, "outside-")),
    },
    {
      name: "ほかのリポジトリ",
      makeFolder: () => makeCheckouts("other").main,
    },
    {
      name: "削除した worktree",
      makeFolder: () => join(temporaryRoot, "removed"),
    },
  ])(
    "セッションが $name にいれば、どこも確かめず、流さなかったことを知らせること",
    ({ name, makeFolder }) => {
      const { main } = makeCheckouts(`from-${name}`);
      const cwd = makeFolder();

      change(main);

      const result = stop(main, { cwd });

      expect(result.status).toBe(0);
      expect(result.stdout).toMatch(
        /^\{"systemMessage":".*流しませんでした。"\}$/v,
      );
      expect(isChecked(main)).toBe(false);
      expect(isChecked(cwd)).toBe(false);
    },
  );

  test("check が失敗したら作業を止め、2回目も失敗したら止めずに知らせること", () => {
    const { main, worktree } = makeCheckouts("broken");

    change(worktree, "broken");

    const first = stop(main, { cwd: worktree });
    const second = stop(main, { cwd: worktree, stop_hook_active: true });

    expect(first.status).toBe(2);
    expect(first.stderr).toContain("bun run check が失敗しました");
    expect(second.status).toBe(0);
    expect(second.stdout).toMatch(/^\{"systemMessage":".*通らないまま.*"\}$/v);
  });
});
