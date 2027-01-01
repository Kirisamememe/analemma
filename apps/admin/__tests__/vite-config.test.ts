import { beforeAll, describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Script, createContext } from "node:vm";
import { build, createServer } from "vite";

import { DEV_ORIGIN, DEV_PROXY_PATH } from "../vite.config";

const ADMIN_ROOT = fileURLToPath(new URL("../", import.meta.url));

const SERVER_ENV_EXAMPLE = new URL(
  "../../server/.env.example",
  import.meta.url,
);

const INLINE_SCRIPT = /<script>(?<code>.*?)<\/script>/sv;

/** 本番のビルドの出力のうち、確かめるもの。 */
type Built = {
  /** index.html の中身。 */
  readonly html: string;
  /** CSS のファイルをつないだ中身。 */
  readonly css: string;
  /** JS の chunk をつないだ中身。 */
  readonly js: string;
};

const buildAdmin = async (): Promise<Built> => {
  const output = await build({
    root: ADMIN_ROOT,
    logLevel: "silent",
    build: { write: false },
  });

  const files = (Array.isArray(output) ? output : [output]).flatMap((result) =>
    "output" in result ? result.output : [],
  );

  const sourceOf = (pattern: RegExp): string =>
    files
      .flatMap((file) =>
        file.type === "asset" && pattern.test(file.fileName)
          ? [file.source]
          : [],
      )
      .map((source) =>
        typeof source === "string" ? source : new TextDecoder().decode(source),
      )
      .join("\n");

  const js = files
    .flatMap((file) => (file.type === "chunk" ? [file.code] : []))
    .join("\n");

  return { html: sourceOf(/^index\.html$/v), css: sourceOf(/\.css$/v), js };
};

/** head の script を実行する、fake のブラウザ。 */
type FakeBrowser = {
  /** localStorage に保存してある値。 */
  readonly stored: Readonly<Record<string, string>>;
  /** `navigator.languages`。 */
  readonly languages: readonly string[];
};

/** head の script が html に設定した値。 */
type Applied = {
  /** html の `lang`。 */
  readonly lang: string;
  /** html の `data-theme`。 */
  readonly theme: string | undefined;
};

const runBootScript = (
  html: string,
  { stored, languages }: FakeBrowser,
): Applied => {
  const dataset: Record<string, string> = {};
  const root = { lang: "", dataset };

  new Script(INLINE_SCRIPT.exec(html)?.groups?.["code"] ?? "").runInContext(
    createContext({
      Intl,
      Set,
      localStorage: { getItem: (key: string) => stored[key] ?? null },
      navigator: { languages },
      document: { documentElement: root },
    }),
  );

  return { lang: root.lang, theme: dataset["theme"] };
};

let built: Built;

const BUILD_TIMEOUT_MS = 60_000; // コンパイラの変換を含むビルドは、遅い環境では hook の既定の5秒を超える

beforeAll(async () => {
  built = await buildAdmin();
}, BUILD_TIMEOUT_MS);

describe("本番のビルド", () => {
  test("部品と hook を、React Compiler のキャッシュを使う形に変換すること", () => {
    expect(built.js.split("react.memo_cache_sentinel").length).toBeGreaterThan(
      10,
    );
  });

  test("CSS の light-dark() を、Lightning CSS の変数に書き換えない", () => {
    expect(built.css).toContain("light-dark(");
    expect(built.css).not.toContain("--lightningcss-");
  });

  test("最大幅の class と本文の query container を CSS に出力すること", () => {
    for (const size of ["sm", "md", "lg", "xl", "2xl"]) {
      expect(built.css).toContain(`max-width:var(--max-width-${size})`);
    }

    expect(built.css).toContain("container-type:inline-size");
  });

  test("スクロールで進む animation を、ブラウザが読めない animation の1行にまとめないこと", () => {
    expect(built.css).toContain("condense-modal-title");
    expect(built.css).toMatch(/animation-timeline:[^;\}]*scroll\(/v);
    expect(built.css).not.toMatch(/animation:[^;\}]*(?:scroll|view)\(/v);
  });

  test("最小幅 360px の指定を CSS に出力すること", () => {
    expect(built.css).toMatch(/body\{[^\}]*min-width:360px/v);
  });

  test("フォントや画像を、data URL として CSS に埋め込まない", () => {
    const embedded = built.css.match(/data:[a-z]+\/[\w+.\-]+/gv);

    expect(embedded ?? []).toEqual([]);
  });

  test("言語と配色を html に設定する script を、head の中で、アプリの script より前に置く", () => {
    const head = built.html.slice(0, built.html.indexOf("</head>"));
    const inline = head.indexOf("<script>");

    expect(inline).toBeGreaterThan(-1);
    expect(inline).toBeLessThan(head.indexOf('<script type="module"'));
  });

  test("head の script は、localStorage に保存した言語と配色を html に設定する", () => {
    expect(
      runBootScript(built.html, {
        stored: { "analemma:locale": "ja", "analemma:theme": "dark" },
        languages: ["en-US"],
      }),
    ).toEqual({ lang: "ja", theme: "dark" });
  });

  test("head の script は、何も保存していなければブラウザの言語に従い、配色を設定しない", () => {
    expect(
      runBootScript(built.html, { stored: {}, languages: ["zh-CN", "en"] }),
    ).toEqual({ lang: "zh-Hans", theme: undefined });
  });
});

describe("開発のときの origin", () => {
  test("server の .env.example の AUTH_ORIGIN と同じ", async () => {
    const env = await readFile(SERVER_ENV_EXAMPLE, "utf8");

    expect(env.split("\n")).toContain(`AUTH_ORIGIN=${DEV_ORIGIN}`);
  });
});

const ALIASED_MODULES = [
  {
    request: "@/i18n/locales",
    file: "../src/i18n/locales.ts",
  },
  {
    request: "@analemma/ui/layout/v-stack",
    file: "../../../packages/ui/src/layout/v-stack.tsx",
  },
] as const;

describe("開発のときの import", () => {
  test.each(["../src/routes/home-page.tsx"])(
    "%s から別名で、管理画面の src/ のモジュール(`@/`)と ui の package のモジュール(`@analemma/ui/`)を解決すること",
    async (path) => {
      const server = await createServer({
        root: ADMIN_ROOT,
        logLevel: "silent",
        optimizeDeps: { noDiscovery: true, include: [] },
        server: { middlewareMode: true, ws: false },
      });

      try {
        const importer = fileURLToPath(new URL(path, import.meta.url));

        const resolved = await Promise.all(
          ALIASED_MODULES.map(({ request }) =>
            server.environments.client.pluginContainer.resolveId(
              request,
              importer,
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

/** fake の server が受け取ったリクエスト。 */
type Received = {
  /** パス。 */
  readonly path: string;
  /** Origin ヘッダー。 */
  readonly origin: string | null;
  /** Sec-Fetch-Site ヘッダー。 */
  readonly site: string | null;
};

describe("開発のときのプロキシ", () => {
  test("/api/ と /media/ で始まるパスを server へプロキシし、Origin・Sec-Fetch-Site・Set-Cookie をそのまま渡す", async () => {
    using upstream = Bun.serve({
      port: 0,
      fetch: (request) =>
        Response.json(
          {
            path: new URL(request.url).pathname,
            origin: request.headers.get("origin"),
            site: request.headers.get("sec-fetch-site"),
          } satisfies Received,
          {
            headers: {
              "Set-Cookie":
                "analemma_session=token; HttpOnly; SameSite=Strict; Path=/",
            },
          },
        ),
    });

    const server = await createServer({
      root: ADMIN_ROOT,
      logLevel: "silent",
      optimizeDeps: { noDiscovery: true, include: [] },
      server: {
        port: 0,
        strictPort: false,
        proxy: { [DEV_PROXY_PATH]: { target: upstream.url.origin } },
      },
    });

    await server.listen();

    try {
      const base = server.resolvedUrls?.local[0] ?? "";

      const api = await fetch(new URL("/api/auth/login/options", base), {
        method: "POST",
        headers: { Origin: DEV_ORIGIN, "Sec-Fetch-Site": "same-origin" },
      });

      const media = await fetch(new URL("/media/abc/640.avif", base), {
        headers: { "Sec-Fetch-Site": "same-origin" },
      });

      const page = await fetch(new URL("/api-guide", base));
      const mediaPage = await fetch(new URL("/media-kit", base));

      expect(await api.json()).toEqual({
        path: "/api/auth/login/options",
        origin: DEV_ORIGIN,
        site: "same-origin",
      });
      expect(api.headers.get("set-cookie")).toBe(
        "analemma_session=token; HttpOnly; SameSite=Strict; Path=/",
      );
      expect(await media.json()).toEqual({
        path: "/media/abc/640.avif",
        origin: null,
        site: "same-origin",
      });
      expect(page.headers.get("content-type")).toStartWith("text/html");
      expect(mediaPage.headers.get("content-type")).toStartWith("text/html");
    } finally {
      await server.close();
    }
  });
});
