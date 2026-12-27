import { type KindDefinition, presetKinds } from "@analemma/contract";

const PRESET_NAMES = new Set(presetKinds.map(({ name }) => name));

/** 送られた種類の名前のうち、プリセットの種類が使っているものを返す。 */
export const findPresetNames = (kinds: readonly KindDefinition[]): string[] =>
  kinds.map(({ name }) => name).filter((name) => PRESET_NAMES.has(name));
