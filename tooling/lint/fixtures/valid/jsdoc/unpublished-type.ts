type Hidden = {
  /** 識別子。 */
  readonly id: string;
};

/** export しない型を参照したままにする。 */
export const marker: Hidden = { id: "hidden" };
