import type { StorybookConfig } from "@storybook/react-vite";
import { fileURLToPath } from "node:url";

import { adaptViteConfig } from "./adapt-vite-config.ts";
import { checkStoryCatalog, STORY_GLOB } from "./check-story-catalog.ts";
import { withCheckedStoryIndex } from "./check-story-index.ts";

const ADMIN_VITE_CONFIG = fileURLToPath(
  new URL("../../admin/vite.config.ts", import.meta.url),
);

const config: StorybookConfig & {
  /** 開発サーバーが /index.json に使う preset。 */
  storyIndexGenerator: typeof withCheckedStoryIndex;
} = {
  storyIndexGenerator: withCheckedStoryIndex,
  framework: "@storybook/react-vite",
  core: {
    disableTelemetry: true,
    builder: {
      name: "@storybook/builder-vite",
      options: { viteConfigPath: ADMIN_VITE_CONFIG },
    },
  },
  /** 検査した story をサイドバーの対象にする。 */
  stories: async () => {
    await checkStoryCatalog();
    return ["../src/" + STORY_GLOB];
  },
  addons: ["@storybook/addon-a11y"],
  staticDirs: [
    {
      from: "../../admin/sample-images",
      to: "/media/samples",
    },
    {
      from: "../../server/src/features/images/delivery/missing-image.svg",
      to: "/media/missing-image.svg",
    },
  ],
  viteFinal: adaptViteConfig,
};

export default config;
