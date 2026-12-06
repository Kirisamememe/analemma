import { existsSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";

/** ローカルの静的ファイルサーバー。 */
export type StaticServer = {
  /** 待ち受けている URL。 */
  readonly url: string;
  /** サーバーを止める関数。 */
  readonly stop: () => void;
};

/** パス解決の入力。 */
export type ResolvePathInput = {
  /** 配信元のルートフォルダ。 */
  readonly rootDir: string;
  /** リクエストの pathname。 */
  readonly pathname: string;
};

/** リクエストの pathname から、ルート配下のファイルパスを解決する。 */
export const resolveStaticPath = ({
  rootDir,
  pathname,
}: ResolvePathInput): string | undefined => {
  let decoded: string;

  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return undefined;
  }

  const normalized =
    decoded === "/" ? "index.html" : decoded.replace(/^\/+/v, "");

  const root = resolve(rootDir);
  const target = resolve(root, normalized);

  if (target !== root && !target.startsWith(`${root}${sep}`)) {
    return undefined;
  }

  return target;
};

/** 静的ビルドのフォルダを 127.0.0.1 の空きポートで配信する。 */
export const startStaticServer = (rootDir: string): StaticServer => {
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const { pathname } = new URL(request.url);
      const target = resolveStaticPath({ rootDir, pathname });

      if (target === undefined || !existsSync(target)) {
        return new Response("Not Found", { status: 404 });
      }

      const filePath = statSync(target).isDirectory()
        ? resolve(target, "index.html")
        : target;

      if (!existsSync(filePath)) {
        return new Response("Not Found", { status: 404 });
      }

      return new Response(Bun.file(filePath));
    },
  });

  return {
    url: `http://127.0.0.1:${String(server.port)}`,
    stop: () => {
      void server.stop(true);
    },
  };
};
