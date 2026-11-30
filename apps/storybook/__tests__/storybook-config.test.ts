import { describe, expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

import {
  BOOT_SCRIPT_PLUGIN,
  BROWSER_TARGET,
} from "@analemma/admin/vite.config";

import { adaptViteConfig } from "../.storybook/adapt-vite-config";

const STORYBOOK_ROOT = fileURLToPath(new URL("../", import.meta.url));

const ADMIN_VITE_CONFIG = fileURLToPath(
  new URL("../../admin/vite.config.ts", import.meta.url),
);

describe("Storybook の Vite の設定", () => {
  test("ビルドの対象を管理画面と同じにし、head に script を書き込む plugin だけを外す", async () => {
    const adapted = await adaptViteConfig({
      plugins: [{ name: BOOT_SCRIPT_PLUGIN }, { name: "keep" }],
      build: { target: "es2020", cssTarget: "chrome100" },
    });

    expect(
      adapted.plugins?.flatMap((plugin) =>
        typeof plugin === "object" && plugin !== null && "name" in plugin
          ? [plugin.name]
          : [],
      ),
    ).toEqual(["keep", "check-story-names"]);
    expect(adapted.build).toEqual({
      target: BROWSER_TARGET,
      cssTarget: BROWSER_TARGET,
    });
  });
});

describe("Storybook の import", () => {
  test.each([
    ".storybook/story-frame.tsx",
    "src/ui/primitives/button.stories.tsx",
  ])(
    "%s から別名で管理画面の src/ のモジュールを解決すること",
    async (path) => {
      const server = await createServer({
        root: STORYBOOK_ROOT,
        configFile: ADMIN_VITE_CONFIG,
        logLevel: "silent",
        optimizeDeps: { noDiscovery: true, include: [] },
        server: { middlewareMode: true, ws: false },
      });

      try {
        const resolved =
          await server.environments.client.pluginContainer.resolveId(
            "@/ui/layout/center",
            `${STORYBOOK_ROOT}${path}`,
          );

        expect(resolved?.id).toBe(
          fileURLToPath(
            new URL("../../admin/src/ui/layout/center.tsx", import.meta.url),
          ),
        );
      } finally {
        await server.close();
      }
    },
  );
});
