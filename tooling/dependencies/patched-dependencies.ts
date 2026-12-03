/** パッチを当てた依存を調べるための入力。 */
export type PatchCheckInput = {
  /** 直下の package.json を読んだ値。 */
  readonly manifest: unknown;
  /** 直下の bun.lock の中身。 */
  readonly lockfile: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const resolvedVersions = (lockfile: string, name: string): Set<string> =>
  new Set(
    lockfile
      .split(`"${name}@`)
      .slice(1)
      .map((rest) => rest.slice(0, rest.indexOf('"'))),
  );

/** パッチを当てた依存(`名前@版`)のうち、lockfile が、パッチを当てた版のほかの版に決めているものを返す。 */
export const unpatchedDependencies = ({
  lockfile,
  manifest,
}: PatchCheckInput): string[] => {
  const patched =
    isRecord(manifest) && isRecord(manifest["patchedDependencies"])
      ? Object.keys(manifest["patchedDependencies"])
      : [];

  return patched.filter((key) => {
    const at = key.lastIndexOf("@");
    const versions = resolvedVersions(lockfile, key.slice(0, at));

    return versions.size !== 1 || !versions.has(key.slice(at + 1));
  });
};
