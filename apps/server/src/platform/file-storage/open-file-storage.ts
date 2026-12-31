import { readdir, rm, stat } from "node:fs/promises";
import { join, resolve } from "node:path";

/** 名前を付けたファイルを書き、読み、削除する置き場所。 */
export type FileStorage = {
  /** 指定した名前のファイルにバイト列を書き込む。 */
  readonly write: (key: string, bytes: Uint8Array) => Promise<void>;
  /** 指定した名前のファイルを読む。 */
  readonly read: (key: string) => Promise<Blob | undefined>;
  /** 指定した名前のファイルを削除する。 */
  readonly remove: (keys: readonly string[]) => Promise<void>;
  /** 置き場所の直下のフォルダにある、ファイルの名前を読む。 */
  readonly list: (folder: string) => Promise<string[]>;
};

const FOLDER = /^[0-9a-z_\-]+$/v;
const FILE_KEY = /^[0-9a-z_\-]+(?:\/[0-9a-z_\-]+)*\.[0-9a-z]+$/v;

const toPath = (root: string, key: string): string => {
  if (!FILE_KEY.test(key)) {
    throw new Error(
      `置き場所のファイルの名前に使えない: ${JSON.stringify(key)}`,
    );
  }

  return join(root, key);
};

const isDirectory = async (path: string): Promise<boolean> => {
  const stats = await stat(path, { throwIfNoEntry: false });

  return stats?.isDirectory() === true;
};

/** フォルダを、ファイルの置き場所として開く。 */
export const openFileStorage = async (
  directory: string,
): Promise<FileStorage> => {
  const root = resolve(directory);

  if (!(await stat(root)).isDirectory()) {
    throw new Error(`フォルダではない: ${root}`);
  }

  return {
    write: async (key, bytes) => {
      await Bun.write(toPath(root, key), bytes);
    },
    read: async (key) => {
      const file = Bun.file(toPath(root, key));

      return (await file.exists()) ? file : undefined;
    },
    remove: async (keys) => {
      const paths = keys.map((key) => toPath(root, key));

      await Promise.all(paths.map(async (path) => rm(path, { force: true })));
    },
    list: async (folder) => {
      if (!FOLDER.test(folder)) {
        throw new Error(
          `置き場所のフォルダの名前に使えない: ${JSON.stringify(folder)}`,
        );
      }

      const path = join(root, folder);

      if (!(await isDirectory(path))) return [];

      const names = await readdir(path);

      return names.map((name) => `${folder}/${name}`);
    },
  };
};
