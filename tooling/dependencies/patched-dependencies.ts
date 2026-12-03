/** パッチを当てた依存を調べるための入力。 */
export type PatchCheckInput = {
  /** 直下の package.json を読んだ値。 */
  readonly manifest: unknown;
  /** 直下の bun.lock の中身。 */
  readonly lockfile: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const resolvedPackages = (lockfile: string): string[] => {
  const parsed: unknown = Bun.JSONC.parse(lockfile);

  if (!isRecord(parsed) || !isRecord(parsed["packages"])) {
    return [];
  }

  return Object.values(parsed["packages"]).flatMap((entry: unknown) => {
    const resolved: unknown = Array.isArray(entry) ? entry[0] : undefined;

    return typeof resolved === "string" ? [resolved] : [];
  });
};

/** パッチを当てた依存(`名前@バージョン`)のうち、lockfile のバージョンと合わないものを返す。 */
export const unpatchedDependencies = ({
  lockfile,
  manifest,
}: PatchCheckInput): string[] => {
  const patched =
    isRecord(manifest) && isRecord(manifest["patchedDependencies"])
      ? Object.keys(manifest["patchedDependencies"])
      : [];

  const resolved = resolvedPackages(lockfile);

  return patched.filter((key) => {
    const at = key.lastIndexOf("@");
    const prefix = key.slice(0, at + 1);

    const versions = new Set(
      resolved
        .filter((id) => id.startsWith(prefix))
        .map((id) => id.slice(prefix.length)),
    );

    return versions.size !== 1 || !versions.has(key.slice(at + 1));
  });
};
