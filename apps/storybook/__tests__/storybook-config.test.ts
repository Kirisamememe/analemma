import { describe, expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { build, createServer } from "vite";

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

const buildStorybookCss = async (): Promise<string> => {
  const output = await build({
    root: STORYBOOK_ROOT,
    configFile: ADMIN_VITE_CONFIG,
    logLevel: "silent",
    build: { write: false, rolldownOptions: { input: ".storybook/app.css" } },
  });

  return (Array.isArray(output) ? output : [output])
    .flatMap((result) => ("output" in result ? result.output : []))
    .flatMap((file) =>
      file.type === "asset" && file.fileName.endsWith(".css")
        ? [file.source]
        : [],
    )
    .map((source) =>
      typeof source === "string" ? source : new TextDecoder().decode(source),
    )
    .join("\n");
};

describe("Storybook の CSS", () => {
  test("ui の package の theme.css の宣言と、@source で管理画面と ui の部品から拾う class を、ビルドした CSS に出力すること", async () => {
    const css = await buildStorybookCss();

    expect(css).toContain("--color-canvas:light-dark(");
    expect(css).toContain("max-width:var(--max-width-form)");
    expect(css).toContain("container-type:inline-size");
    expect(css).toContain("container:conditions/inline-size"); // 管理画面の部品だけが使う class
  });
});

const ALIASED_MODULES = [
  {
    request: "@/i18n/locales",
    file: "../../admin/src/i18n/locales.ts",
  },
  {
    request: "@analemma/ui/layout/constrained-box",
    file: "../../../packages/ui/src/layout/constrained-box.tsx",
  },
] as const;

describe("Storybook の import", () => {
  test.each([
    ".storybook/story-frame.tsx",
    "src/ui/primitives/button.stories.tsx",
  ])(
    "%s から別名で、管理画面の src/ のモジュール(`@/`)と ui の package のモジュール(`@analemma/ui/`)を解決すること",
    async (path) => {
      const server = await createServer({
        root: STORYBOOK_ROOT,
        configFile: ADMIN_VITE_CONFIG,
        logLevel: "silent",
        optimizeDeps: { noDiscovery: true, include: [] },
        server: { middlewareMode: true, ws: false },
      });

      try {
        const resolved = await Promise.all(
          ALIASED_MODULES.map(({ request }) =>
            server.environments.client.pluginContainer.resolveId(
              request,
              `${STORYBOOK_ROOT}${path}`,
            ),
          ),
        );

        expect(resolved.map((module) => module?.id)).toEqual(
          ALIASED_MODULES.map(({ file }) =>
            fileURLToPath(new URL(file, import.meta.url)),
          ),
        );
      } finally {
        await server.close();
      }
    },
  );
});
