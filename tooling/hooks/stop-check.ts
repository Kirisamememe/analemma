import { spawnSync } from "node:child_process";

const MAX_OUTPUT_LINES = 80;

const isRetry = (input: unknown): boolean =>
  typeof input === "object" &&
  input !== null &&
  "stop_hook_active" in input &&
  input.stop_hook_active === true;

const sessionFolder = (input: unknown): string | undefined =>
  typeof input === "object" &&
  input !== null &&
  "cwd" in input &&
  typeof input.cwd === "string"
    ? input.cwd
    : undefined;

/** フォルダを含む作業ツリー。 */
type Checkout = {
  /** 作業ツリーの一番上のフォルダ。 */
  readonly root: string;
  /** どの worktree からも同じになる、リポジトリの `.git`。 */
  readonly repository: string;
};

const findCheckout = (folder: string): Checkout | undefined => {
  const result = spawnSync(
    "git",
    [
      "rev-parse",
      "--path-format=absolute",
      "--show-toplevel",
      "--git-common-dir",
    ],
    { cwd: folder, encoding: "utf8" },
  );

  if (result.status !== 0) {
    return undefined;
  }

  const [root, repository] = result.stdout.trimEnd().split("\n");

  return root === undefined || repository === undefined
    ? undefined
    : { root, repository };
};

const findSessionRoot = (input: unknown): string | undefined => {
  const folder = sessionFolder(input);
  const checkout = folder === undefined ? undefined : findCheckout(folder);

  return checkout?.repository === findCheckout(import.meta.dirname)?.repository
    ? checkout?.root
    : undefined;
};

const hasChanges = (root: string): boolean => {
  const status = spawnSync("git", ["status", "--porcelain"], {
    cwd: root,
    encoding: "utf8",
  });

  return status.status !== 0 || status.stdout.trim() !== "";
};

const tail = (text: string): string =>
  text.trimEnd().split("\n").slice(-MAX_OUTPUT_LINES).join("\n");

const notify = (systemMessage: string): void => {
  process.stdout.write(JSON.stringify({ systemMessage }));
};

const rawInput = await Bun.stdin.text();
const input: unknown = rawInput.trim() === "" ? {} : JSON.parse(rawInput);
const root = findSessionRoot(input);

if (root === undefined) {
  notify(
    "セッションが今いるフォルダはこのリポジトリの作業ツリーではないので、bun run check を流しませんでした。",
  );
} else if (hasChanges(root)) {
  const check = spawnSync("bun", ["run", "check"], {
    cwd: root,
    encoding: "utf8",
  });

  if (check.status !== 0 && isRetry(input)) {
    notify(
      "bun run check が通らないまま作業が終わりました。直すよう Claude に頼んでください。",
    );
  } else if (check.status !== 0) {
    process.stderr.write(
      `bun run check が失敗しました。直してから作業を終えてください。\n\n${tail(`${check.stdout}\n${check.stderr}`)}\n`,
    );
    process.exitCode = 2;
  }
}
