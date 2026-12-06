import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { resolveStaticPath, startStaticServer } from "../static-server";

describe("static-server", () => {
  test("ルート外のパスを拒否し、/ を index.html に解決すること", () => {
    const rootDir = "/tmp/visual-diff-root";

    expect(resolveStaticPath({ rootDir, pathname: "/" })).toBe(
      join(rootDir, "index.html"),
    );
    expect(
      resolveStaticPath({ rootDir, pathname: "/../etc/passwd" }),
    ).toBeUndefined();
    expect(
      resolveStaticPath({ rootDir, pathname: "/%2e%2e/secret" }),
    ).toBeUndefined();
  });

  test("実サーバーが既存ファイルを 200、不在パスを 404 で返すこと", async () => {
    const rootDir = mkdtempSync(join(tmpdir(), "analemma-static-server-"));
    writeFileSync(join(rootDir, "index.html"), "<!doctype html><p>ok</p>");
    const server = startStaticServer(rootDir);

    try {
      const okResponse = await fetch(`${server.url}/`);
      const missingResponse = await fetch(`${server.url}/missing.txt`);

      expect(okResponse.status).toBe(200);
      expect(await okResponse.text()).toContain("ok");
      expect(missingResponse.status).toBe(404);
    } finally {
      server.stop();
      rmSync(rootDir, { recursive: true, force: true });
    }
  });
});
