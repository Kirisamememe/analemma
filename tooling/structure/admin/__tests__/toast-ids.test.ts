import { describe, expect, test } from "bun:test";

import { checkAdminToastIds } from "../toast-ids";

const source = (name: string, text: string) => ({
  path: `apps/admin/src/features/${name}`,
  text,
});

describe("checkAdminToastIds", () => {
  test("別のファイルで同じ固定 ID を使うと衝突として検出する", () => {
    const result = checkAdminToastIds([
      source(
        "a.ts",
        `const toast = useToast(); toast.show({ id: "login", tone: "danger", message: "a" });`,
      ),
      source(
        "b.ts",
        `const toast = useToast(); toast.show({ id: "login", tone: "danger", message: "b" });`,
      ),
    ]);

    expect(result.count).toBe(2);
    expect(result.violations).toHaveLength(1);
  });

  test("テンプレート ID のプレフィックス重複と固定 ID との包含関係を検出する", () => {
    const overlappingPrefixes = checkAdminToastIds([
      source(
        "a.ts",
        `const toast = useToast(); toast.show({ id: \`image:\${id}\`, tone: "danger", message: "a" });`,
      ),
      source(
        "b.ts",
        `const toast = useToast(); toast.show({ id: \`image:edit:\${id}\`, tone: "danger", message: "b" });`,
      ),
    ]);

    expect(overlappingPrefixes.violations).toHaveLength(1);

    const prefixAndExact = checkAdminToastIds([
      source(
        "a.ts",
        `const toast = useToast(); toast.show({ id: \`image-\${id}\`, tone: "danger", message: "a" });`,
      ),
      source(
        "b.ts",
        `const toast = useToast(); toast.show({ id: "image-delete", tone: "danger", message: "b" });`,
      ),
    ]);

    expect(prefixAndExact.violations).toHaveLength(1);
  });

  test("静的に解決できない ID と空文字の ID を検出する", () => {
    const result = checkAdminToastIds([
      source(
        "a.ts",
        `const toast = useToast(); const run = (id: string) => toast.close(id);`,
      ),
      source(
        "b.ts",
        `const toast = useToast(); toast.show({ id: "", tone: "danger", message: "b" });`,
      ),
    ]);

    expect(result.violations).toHaveLength(2);
  });

  test("分割代入の useToast・同一ファイル内での再利用・重複しない固定 ID は通す", () => {
    const result = checkAdminToastIds([
      source(
        "a.ts",
        `const ID = "log-out"; const { show, close } = useToast(); show({ id: ID, tone: "danger", message: "a" }); close(ID);`,
      ),
      source(
        "b.ts",
        `const toast = useToast(); toast.show({ id: "log-out-all", tone: "danger", message: "b" }); toast.show({ tone: "success", message: "ok" });`,
      ),
    ]);

    expect(result.count).toBe(2);
    expect(result.violations).toEqual([]);
  });
});
